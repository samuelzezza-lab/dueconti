import test from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { runOrphanCleanup } from "./cleanup-orphaned-storage.mjs";

const org = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const doc = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const old = "2020-01-01T00:00:00.000Z";
const recent = "2026-12-18T12:00:00.000Z";

function mockFetch({ failInventory = false, invalidReference = false, invalidExtractedReference = false, invalidVersionReference = false } = {}) {
  const deleted = [];
  const fetcher = async (input, init = {}) => {
    const url = new URL(input);
    if (url.pathname === "/rest/v1/documents") {
      if (failInventory) return new Response("no", { status: 500 });
      return Response.json([{ organization_id: org, id: doc, object_key: invalidReference ? org + "/" + doc + "/../escape.pdf" : org + "/" + doc + "/original.pdf", extracted_text_key: invalidExtractedReference ? org + "/cccccccc-cccc-4ccc-8ccc-cccccccccccc/foreign.txt" : org + "/" + doc + "/text.txt" }]);
    }
    if (url.pathname === "/rest/v1/patient_message_versions") {
      return Response.json(invalidVersionReference ? [{ organization_id: org, document_id: doc, content_object_key: org + "/cccccccc-cccc-4ccc-8ccc-cccccccccccc/patient.txt" }] : []);
    }
    if (url.pathname.includes("/storage/v1/object/list/")) {
      const bucket = decodeURIComponent(url.pathname.split("/").pop());
      const prefix = JSON.parse(init.body ?? "{}").prefix ?? "";
      if (bucket === "sanita360-private-documents" && prefix === "") return Response.json([
        { name: org, id: null, metadata: null },
      ]);
      if (bucket === "sanita360-private-documents" && prefix === org) return Response.json([{ name: doc, id: null, metadata: null }]);
      if (bucket === "sanita360-private-documents" && prefix === org + "/" + doc) return Response.json([
        { name: "original.pdf", id: "1", created_at: old, metadata: { mimetype: "application/pdf" } },
        { name: "text.txt", id: "2", created_at: old, metadata: { mimetype: "text/plain" } },
        { name: "orphan.pdf", id: "3", created_at: old, metadata: { mimetype: "application/pdf" } },
        { name: "new.pdf", id: "4", created_at: recent, metadata: { mimetype: "application/pdf" } },
      ]);
      return Response.json([]);
    }
    if (url.pathname.startsWith("/storage/v1/object/") && init.method === "DELETE") {
      deleted.push({ path: url.pathname, body: JSON.parse(init.body ?? "{}") });
      return new Response(null, { status: 200 });
    }
    throw new Error("Unexpected mock request: " + url.pathname);
  };
  return { fetcher, deleted };
}

test("dry-run reports only old unreferenced objects and never deletes", async () => {
  const { fetcher, deleted } = mockFetch();
  const result = await runOrphanCleanup({ baseUrl: "https://abcdefghijklmnopqrst.supabase.co", serviceKey: "test", fetcher, now: new Date("2026-12-19"), apply: false });
  assert.equal(result.orphanCandidates, 1);
  assert.equal(result.deletedObjects, 0);
  assert.equal(deleted.length, 0);
});

test("apply deletes only the orphan object", async () => {
  const { fetcher, deleted } = mockFetch();
  const result = await runOrphanCleanup({ baseUrl: "https://abcdefghijklmnopqrst.supabase.co", serviceKey: "test", fetcher, now: new Date("2026-12-19"), apply: true });
  assert.equal(result.deletedObjects, 1);
  assert.equal(deleted.length, 1);
  assert.equal(deleted[0].path, "/storage/v1/object/sanita360-private-documents");
  assert.deepEqual(deleted[0].body.prefixes, [org + "/" + doc + "/orphan.pdf"]);
});

test("database inventory failure aborts before Storage listing or deletion", async () => {
  const { fetcher, deleted } = mockFetch({ failInventory: true });
  await assert.rejects(() => runOrphanCleanup({ baseUrl: "https://abcdefghijklmnopqrst.supabase.co", serviceKey: "test", fetcher, apply: true }), /HTTP 500/);
  assert.equal(deleted.length, 0);
});

test("unsafe database object references abort before any deletion", async () => {
  const { fetcher, deleted } = mockFetch({ invalidReference: true });
  await assert.rejects(() => runOrphanCleanup({
    baseUrl: "https://abcdefghijklmnopqrst.supabase.co", serviceKey: "test", fetcher, apply: true,
  }), /Invalid document reference/);
  assert.equal(deleted.length, 0);
});

test("cleanup refuses an age threshold shorter than one day", async () => {
  await assert.rejects(() => runOrphanCleanup({ baseUrl: "https://abcdefghijklmnopqrst.supabase.co", serviceKey: "test", minAgeHours: 1 }), /between 24 hours/);
});


test("scheduled Storage cleanup is inventory-only; deletion requires explicit manual approval", () => {
  const workflow = readFileSync(resolve(process.cwd(), ".github/workflows/sanita360-storage-cleanup.yml"), "utf8");
  assert.match(workflow, /github\.event_name == 'workflow_dispatch' && inputs\.apply == true/);
  assert.doesNotMatch(workflow, /github\.event_name == 'schedule' \|\| inputs\.apply == true/);
});


test("cross-document extracted-text reference aborts cleanup", async () => {
  const { fetcher, deleted } = mockFetch({ invalidExtractedReference: true });
  await assert.rejects(() => runOrphanCleanup({
    baseUrl: "https://abcdefghijklmnopqrst.supabase.co", serviceKey: "test", fetcher, apply: true,
  }), /extracted-text reference or cross-document object path/);
  assert.equal(deleted.length, 0);
});

test("cross-document patient-version reference aborts cleanup", async () => {
  const { fetcher, deleted } = mockFetch({ invalidVersionReference: true });
  await assert.rejects(() => runOrphanCleanup({
    baseUrl: "https://abcdefghijklmnopqrst.supabase.co", serviceKey: "test", fetcher, apply: true,
  }), /patient-version reference or cross-document object path/);
  assert.equal(deleted.length, 0);
});
