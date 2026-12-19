import { pathToFileURL } from "node:url";

const LEDGER_BUCKET = "sanita360-deletion-ledger";
const DATA_BUCKET = "sanita360-private-documents";
const PAGE_SIZE = 100;

function projectRef(url) {
  const host = new URL(url).hostname;
  const match = host.match(/^([a-z0-9]{20})\\.supabase\\.co$/);
  if (!match) throw new Error("Supabase project URL must identify a hosted project");
  return match[1];
}
function uuid(value) {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
function safeKey(value) {
  return typeof value === "string" && value.length <= 1024 && !value.startsWith("/") &&
    !value.includes("\\\\") && !value.includes("\\0") &&
    value.split("/").every((part) => part && part !== "." && part !== "..");
}
function belongsToDocument(key, organizationId, documentId) {
  const prefix = organizationId + "/" + documentId + "/";
  return safeKey(key) && key.startsWith(prefix) && key.length > prefix.length;
}
async function request(fetcher, base, key, path, init = {}, schema = "public") {
  const response = await fetcher(new URL(path, base), {
    ...init, redirect: "error", signal: AbortSignal.timeout(30_000),
    headers: {
      apikey: key, Authorization: "Bearer " + key,
      ...(init.headers ?? {}),
      ...(schema !== "public" ? { "Accept-Profile": schema, "Content-Profile": schema } : {}),
    },
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error("Supabase restore reconciliation request failed with HTTP " + response.status);
  }
  return response;
}
async function listLedger(fetcher, sourceUrl, sourceKey, prefix = "") {
  const all = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const url = new URL("/storage/v1/object/list/" + LEDGER_BUCKET, sourceUrl);
    const response = await request(fetcher, sourceUrl, sourceKey, url.pathname + url.search, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prefix, limit: PAGE_SIZE, offset, sortBy: { column: "name", order: "asc" } }),
    });
    const entries = await response.json();
    if (!Array.isArray(entries)) throw new Error("Invalid deletion-ledger listing");
    for (const entry of entries) {
      if (!entry || typeof entry.name !== "string" || !entry.name || entry.name.includes("/") || entry.name === "." || entry.name === "..") {
        throw new Error("Unsafe deletion-ledger entry");
      }
      const key = prefix ? prefix + "/" + entry.name : entry.name;
      if (entry.id === null && !entry.metadata) all.push(...await listLedger(fetcher, sourceUrl, sourceKey, key));
      else all.push(key);
    }
    if (entries.length < PAGE_SIZE) break;
  }
  return all;
}

export async function reconcileDeletionLedger({
  sourceUrl, sourceKey, targetUrl, targetKey, expectedSourceProjectRef, confirm,
  fetcher = fetch,
} = {}) {
  if (!sourceUrl || !sourceKey || !targetUrl || !targetKey) throw new Error("Source and target Supabase credentials are required");
  if (new URL(sourceUrl).protocol !== "https:" || new URL(targetUrl).protocol !== "https:") throw new Error("Source and target must use HTTPS");
  const sourceRef = projectRef(sourceUrl);
  const targetRef = projectRef(targetUrl);
  if (sourceRef === targetRef || sourceRef !== expectedSourceProjectRef) throw new Error("Deletion ledger source does not match the backup source project");
  if (confirm !== "RECONCILE_DELETIONS_TO_" + targetRef) throw new Error("Explicit destination reconciliation confirmation is required");

  const keys = await listLedger(fetcher, sourceUrl, sourceKey);
  if (keys.length > 100_000) throw new Error("Deletion ledger exceeds the 100,000 tombstone safety limit");
  let reconciled = 0;
  for (const ledgerKey of keys) {
    const ledgerParts = ledgerKey.split("/");
    if (ledgerParts.length !== 4 || ledgerParts[0] !== "v1" || !uuid(ledgerParts[1]) ||
        !uuid(ledgerParts[2]) || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\.json$/i.test(ledgerParts[3]) ||
        !safeKey(ledgerKey)) {
      throw new Error("Unsupported deletion-ledger object path");
    }
    const encoded = ledgerKey.split("/").map(encodeURIComponent).join("/");
    const body = await request(fetcher, sourceUrl, sourceKey, "/storage/v1/object/authenticated/" + LEDGER_BUCKET + "/" + encoded);
    const tombstone = await body.json();
    if (!tombstone || tombstone.schemaVersion !== 1 || !uuid(tombstone.organizationId) ||
        !uuid(tombstone.documentId) || typeof tombstone.deletedAt !== "string" ||
        !Number.isFinite(Date.parse(tombstone.deletedAt)) ||
        tombstone.organizationId !== ledgerParts[1] || tombstone.documentId !== ledgerParts[2]) {
      throw new Error("Invalid deletion tombstone; restore reconciliation aborted");
    }

    const query = new URLSearchParams({
      select: "object_key,extracted_text_key",
      organization_id: "eq." + tombstone.organizationId,
      id: "eq." + tombstone.documentId,
      limit: "2",
    });
    const docsResponse = await request(fetcher, targetUrl, targetKey, "/rest/v1/documents?" + query, {}, "medora");
    const docs = await docsResponse.json();
    if (!Array.isArray(docs) || docs.length > 1) throw new Error("Invalid restored document lookup");
    const versionQuery = new URLSearchParams({
      select: "content_object_key",
      organization_id: "eq." + tombstone.organizationId,
      document_id: "eq." + tombstone.documentId,
      limit: "501",
    });
    const versionsResponse = await request(fetcher, targetUrl, targetKey, "/rest/v1/patient_message_versions?" + versionQuery, {}, "medora");
    const versions = await versionsResponse.json();
    if (!Array.isArray(versions) || versions.length > 500) throw new Error("Invalid restored document-version lookup");

    const keysToDelete = new Set();
    for (const doc of docs) {
      if (!belongsToDocument(doc.object_key, tombstone.organizationId, tombstone.documentId)) {
        throw new Error("Restored document object key escapes its organization/document boundary");
      }
      keysToDelete.add(doc.object_key);
      if (doc.extracted_text_key !== null) {
        if (!belongsToDocument(doc.extracted_text_key, tombstone.organizationId, tombstone.documentId)) {
          throw new Error("Restored OCR object key escapes its organization/document boundary");
        }
        keysToDelete.add(doc.extracted_text_key);
      }
    }
    for (const version of versions) {
      if (!belongsToDocument(version.content_object_key, tombstone.organizationId, tombstone.documentId)) {
        throw new Error("Restored patient-version object key escapes its organization/document boundary");
      }
      keysToDelete.add(version.content_object_key);
    }
    if (keysToDelete.size) {
      const deleteResponse = await request(fetcher, targetUrl, targetKey, "/storage/v1/object/" + DATA_BUCKET, {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prefixes: [...keysToDelete] }),
      });
      await deleteResponse.body?.cancel();
    }

    const rpc = await request(fetcher, targetUrl, targetKey, "/rest/v1/rpc/apply_document_deletion_tombstone", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ p_organization_id: tombstone.organizationId, p_document_id: tombstone.documentId }),
    }, "medora");
    const applied = await rpc.json();
    if (applied !== true) throw new Error("Restored database rejected deletion tombstone");
    reconciled += 1;
  }
  return { sourceProjectRef: sourceRef, targetProjectRef: targetRef, tombstonesRead: keys.length, tombstonesApplied: reconciled };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await reconcileDeletionLedger({
    sourceUrl: process.env.SOURCE_LEDGER_SUPABASE_URL,
    sourceKey: process.env.SOURCE_LEDGER_SERVICE_ROLE_KEY,
    targetUrl: process.env.SUPABASE_URL,
    targetKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    expectedSourceProjectRef: process.env.EXPECTED_SOURCE_PROJECT_REF,
    confirm: process.env.RESTORE_CONFIRM,
  });
  process.stdout.write(JSON.stringify(result) + "\\n");
}
