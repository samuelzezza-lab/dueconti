import { pathToFileURL } from "node:url";

const DEFAULT_BUCKETS = ["sanita360-private-documents", "sanita360-document-quarantine"];
const PAGE_SIZE = 100;
const MAX_OBJECTS_PER_RUN = 500;
const DEFAULT_MIN_AGE_HOURS = 24;

function assertUuid(value) {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
function safeKey(key) {
  return typeof key === "string" && key.length <= 1024 &&
    !key.startsWith("/") && !key.includes("\\") && !key.includes("\0") &&
    key.split("/").every((part) => part && part !== "." && part !== "..");
}
function belongsToDocument(key, organizationId, documentId) {
  const prefix = organizationId + "/" + documentId + "/";
  return safeKey(key) && key.startsWith(prefix) && key.length > prefix.length;
}

async function api(fetcher, url, key, init = {}) {
  const response = await fetcher(url, {
    ...init,
    redirect: "error",
    signal: AbortSignal.timeout(30_000),
    headers: { apikey: key, Authorization: "Bearer " + key, ...(init.headers ?? {}) },
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error("Supabase API request failed with HTTP " + response.status);
  }
  return response;
}

async function readAllRows({ origin, serviceKey, fetcher, schema, table, select }) {
  const rows = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const url = new URL("/rest/v1/" + table, origin);
    url.searchParams.set("select", select);
    url.searchParams.set("limit", String(PAGE_SIZE));
    url.searchParams.set("offset", String(offset));
    const response = await api(fetcher, url, serviceKey, {
      headers: { "Accept-Profile": schema },
    });
    const page = await response.json();
    if (!Array.isArray(page)) throw new Error("Invalid database inventory response");
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
    if (offset > 1_000_000) throw new Error("Database inventory exceeded safety pagination limit");
  }
  return rows;
}

async function listFolder({ origin, serviceKey, fetcher, bucket, prefix = "" }) {
  const found = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const url = new URL("/storage/v1/object/list/" + encodeURIComponent(bucket), origin);
    const response = await api(fetcher, url, serviceKey, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prefix, limit: PAGE_SIZE, offset, sortBy: { column: "name", order: "asc" } }),
    });
    const entries = await response.json();
    if (!Array.isArray(entries)) throw new Error("Invalid Storage listing response");
    for (const entry of entries) {
      if (!entry || typeof entry.name !== "string" || entry.name.includes("/") || !entry.name || entry.name === "." || entry.name === "..") {
        throw new Error("Unsafe Storage listing entry");
      }
      const key = prefix ? prefix + "/" + entry.name : entry.name;
      if (!safeKey(key)) throw new Error("Unsafe Storage object key; cleanup aborted");
      if (entry.id === null && !entry.metadata) {
        found.push(...await listFolder({ origin, serviceKey, fetcher, bucket, prefix: key }));
      } else {
        found.push({ key, createdAt: entry.created_at ?? entry.updated_at ?? null });
      }
    }
    if (entries.length < PAGE_SIZE) break;
  }
  return found;
}

export async function runOrphanCleanup({
  baseUrl,
  serviceKey,
  fetcher = fetch,
  apply = false,
  now = new Date(),
  minAgeHours = DEFAULT_MIN_AGE_HOURS,
  maxObjects = MAX_OBJECTS_PER_RUN,
  buckets = DEFAULT_BUCKETS,
} = {}) {
  if (!baseUrl || !serviceKey) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
  if (!Number.isInteger(minAgeHours) || minAgeHours < 24 || minAgeHours > 24 * 90) throw new Error("minAgeHours must be between 24 hours and 90 days");
  if (!Number.isInteger(maxObjects) || maxObjects < 1 || maxObjects > MAX_OBJECTS_PER_RUN) throw new Error("maxObjects must be between 1 and 500");
  const origin = new URL(baseUrl);
  if (origin.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(origin.hostname)) throw new Error("Supabase endpoint must use HTTPS");

  // If either inventory is incomplete, the run aborts before any deletion.
  const [documents, versions] = await Promise.all([
    readAllRows({ origin, serviceKey, fetcher, schema: "medora", table: "documents", select: "organization_id,id,object_key,extracted_text_key" }),
    readAllRows({ origin, serviceKey, fetcher, schema: "medora", table: "patient_message_versions", select: "organization_id,document_id,content_object_key" }),
  ]);
  const referenced = new Set();
  for (const row of documents) {
    if (!assertUuid(row.organization_id) || !assertUuid(row.id) ||
        !belongsToDocument(row.object_key, row.organization_id, row.id)) {
      throw new Error("Invalid document reference or cross-document object path; cleanup aborted");
    }
    referenced.add("sanita360-private-documents/" + row.object_key);
    if (row.extracted_text_key !== null) {
      if (!belongsToDocument(row.extracted_text_key, row.organization_id, row.id)) {
        throw new Error("Invalid extracted-text reference or cross-document object path; cleanup aborted");
      }
      referenced.add("sanita360-private-documents/" + row.extracted_text_key);
    }
  }
  for (const row of versions) {
    if (!assertUuid(row.organization_id) || !assertUuid(row.document_id) ||
        !belongsToDocument(row.content_object_key, row.organization_id, row.document_id)) {
      throw new Error("Invalid patient-version reference or cross-document object path; cleanup aborted");
    }
    referenced.add("sanita360-private-documents/" + row.content_object_key);
  }

  const cutoff = now.getTime() - minAgeHours * 60 * 60 * 1000;
  const candidates = [];
  let scanned = 0;
  for (const bucket of buckets) {
    if (!DEFAULT_BUCKETS.includes(bucket)) throw new Error("Unapproved bucket in cleanup request");
    const objects = await listFolder({ origin, serviceKey, fetcher, bucket });
    for (const object of objects) {
      scanned += 1;
      if (scanned > 100_000) throw new Error("Storage inventory exceeded safety limit");
      if (referenced.has(bucket + "/" + object.key)) continue;
      const [organizationId, documentId, ...remainingPath] = object.key.split("/");
      if (!assertUuid(organizationId) || !assertUuid(documentId) || remainingPath.length < 1) continue;
      const created = Date.parse(object.createdAt ?? "");
      if (!Number.isFinite(created) || created > cutoff) continue;
      candidates.push({ bucket, key: object.key });
      if (candidates.length > maxObjects) throw new Error("Too many orphan candidates; lower the batch size and rerun");
    }
  }

  if (apply && candidates.length) {
    for (const candidate of candidates) {
      const url = new URL("/storage/v1/object/" + encodeURIComponent(candidate.bucket), origin);
      await api(fetcher, url, serviceKey, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prefixes: [candidate.key] }) });
    }
  }
  return {
    mode: apply ? "apply" : "dry-run",
    scannedObjects: scanned,
    referencedObjects: referenced.size,
    orphanCandidates: candidates.length,
    deletedObjects: apply ? candidates.length : 0,
    // Never return object keys: they may encode sensitive tenant/document identifiers.
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const apply = process.argv.includes("--apply");
  const result = await runOrphanCleanup({
    baseUrl: process.env.SUPABASE_URL,
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    apply,
  });
  process.stdout.write(JSON.stringify(result) + "\n");
}
