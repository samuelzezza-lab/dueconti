import test from "node:test";
import assert from "node:assert/strict";
import { reconcileDeletionLedger } from "./reconcile-deletion-ledger.mjs";

const source = "https://abcdefghijklmnopqrst.supabase.co";
const target = "https://zyxwvutsrqponmlkjihg.supabase.co";
const org = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const doc = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function mock() {
  const calls = [];
  const fetcher = async (input, init = {}) => {
    const url = new URL(input);
    calls.push({ path: url.pathname, method: init.method ?? "GET", body: init.body });
    if (url.pathname === "/storage/v1/object/list/sanita360-deletion-ledger") {
      const prefix = JSON.parse(init.body ?? "{}").prefix ?? "";
      if (prefix === "") return Response.json([{ name: "v1", id: null, metadata: null }]);
      if (prefix === "v1") return Response.json([{ name: org, id: null, metadata: null }]);
      if (prefix === "v1/" + org) return Response.json([{ name: doc, id: null, metadata: null }]);
      if (prefix === "v1/" + org + "/" + doc) return Response.json([{ name: "cccccccc-cccc-4ccc-8ccc-cccccccccccc.json", id: "ledger-1", created_at: "2026-12-18T00:00:00Z", metadata: { mimetype: "application/json" } }]);
      return Response.json([]);
    }
    if (url.pathname.includes("/storage/v1/object/authenticated/")) {
      return Response.json({ schemaVersion: 1, organizationId: org, documentId: doc, deletedAt: "2026-12-18T00:00:00Z" });
    }
    if (url.pathname === "/rest/v1/documents") return Response.json([{ object_key: org + "/" + doc + "/original.pdf", extracted_text_key: org + "/" + doc + "/text.txt" }]);
    if (url.pathname === "/rest/v1/patient_message_versions") return Response.json([{ content_object_key: org + "/" + doc + "/patient.txt" }]);
    if (url.pathname === "/storage/v1/object/sanita360-private-documents" && init.method === "DELETE") return new Response(null, { status: 200 });
    if (url.pathname === "/rest/v1/rpc/apply_document_deletion_tombstone") return Response.json(true);
    throw new Error("Unexpected request " + url.pathname);
  };
  return { fetcher, calls };
}

test("replays tombstones against the isolated restore and removes linked objects first", async () => {
  const { fetcher, calls } = mock();
  const result = await reconcileDeletionLedger({
    sourceUrl: source, sourceKey: "source-secret", targetUrl: target, targetKey: "target-secret",
    expectedSourceProjectRef: "abcdefghijklmnopqrst", confirm: "RECONCILE_DELETIONS_TO_zyxwvutsrqponmlkjihg", fetcher,
  });
  assert.equal(result.tombstonesApplied, 1);
  const deletion = calls.find((call) => call.method === "DELETE");
  assert.deepEqual(JSON.parse(deletion.body).prefixes.sort(), [
    org + "/" + doc + "/original.pdf", org + "/" + doc + "/text.txt", org + "/" + doc + "/patient.txt",
  ].sort());
  assert.ok(calls.findIndex((call) => call.method === "DELETE") < calls.findIndex((call) => call.path.endsWith("/apply_document_deletion_tombstone")));
});

test("refuses to reconcile into the source project or without exact target confirmation", async () => {
  await assert.rejects(() => reconcileDeletionLedger({
    sourceUrl: source, sourceKey: "s", targetUrl: target, targetKey: "t",
    expectedSourceProjectRef: "abcdefghijklmnopqrst", confirm: "YES", fetcher: mock().fetcher,
  }), /Explicit destination/);
});
