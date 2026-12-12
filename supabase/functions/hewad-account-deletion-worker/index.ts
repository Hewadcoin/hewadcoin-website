import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-deletion-timestamp, x-deletion-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: cors });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed." });
  if (!URL || !SERVICE) return reply(500, { error: "Deletion worker is not configured." });

  const timestamp = req.headers.get("x-deletion-timestamp") || "";
  const signature = req.headers.get("x-deletion-signature") || "";
  const rawBody = await req.text();
  let parsed: Record<string, unknown>;
  try { parsed = JSON.parse(rawBody); } catch { return reply(400, { error: "Invalid worker request." }); }
  if (parsed.action !== "process") return reply(400, { error: "Unsupported worker action." });

  const admin = createClient(URL, SERVICE, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const canonicalBody = '{"action":"process"}';
  const authorization = await admin.rpc("hwc_account_deletion_worker_authorized", {
    p_timestamp: timestamp,
    p_body: canonicalBody,
    p_signature: signature,
  });
  if (authorization.error || authorization.data !== true) {
    return reply(401, { error: "Worker authentication failed." });
  }

  const dueResult = await admin.rpc("hwc_account_deletion_due");
  if (dueResult.error) return reply(500, { error: "Could not load due deletion requests." });
  const due = Array.isArray(dueResult.data) ? dueResult.data : [];
  let completed = 0;
  let failed = 0;
  const outcomes: Array<{ reference: string; status: string }> = [];

  for (const item of due.slice(0, 20)) {
    const requestId = String(item?.id || "");
    if (!requestId) continue;
    let reference = requestId;
    try {
      const prepared = await admin.rpc("hwc_account_deletion_prepare", { p_request_id: requestId });
      if (prepared.error || !prepared.data?.user_id) {
        const message = prepared.error?.message || "Deletion preparation failed.";
        await admin.rpc("hwc_account_deletion_fail", { p_request_id: requestId, p_error: message });
        failed++;
        outcomes.push({ reference, status: "waiting: " + message.slice(0, 120) });
        continue;
      }

      const userId = String(prepared.data.user_id);
      const objects = Array.isArray(prepared.data.objects) ? prepared.data.objects : [];

      const authLookup = await admin.auth.admin.getUserById(userId);
      if (authLookup.error) {
        const missing = authLookup.error.status === 404 || /not found|does not exist/i.test(authLookup.error.message || "");
        if (!missing) throw authLookup.error;
      } else if (authLookup.data?.user) {
        const deletion = await admin.auth.admin.deleteUser(userId);
        if (deletion.error && !/not found|does not exist/i.test(deletion.error.message || "")) {
          throw deletion.error;
        }
      }

      const grouped = new Map<string, string[]>();
      for (const object of objects) {
        const bucket = String(object?.bucket_id || "");
        const path = String(object?.name || "");
        if (!bucket || !path) continue;
        if (!grouped.has(bucket)) grouped.set(bucket, []);
        grouped.get(bucket)!.push(path);
      }
      for (const [bucket, paths] of grouped.entries()) {
        for (let i = 0; i < paths.length; i += 100) {
          const removed = await admin.storage.from(bucket).remove(paths.slice(i, i + 100));
          if (removed.error) throw removed.error;
        }
      }

      const finalized = await admin.rpc("hwc_account_deletion_finalize", { p_request_id: requestId });
      if (finalized.error || finalized.data !== true) {
        throw finalized.error || new Error("Deletion finalization could not be confirmed.");
      }
      completed++;
      outcomes.push({ reference, status: "deleted" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Deletion worker failed.";
      await admin.rpc("hwc_account_deletion_fail", { p_request_id: requestId, p_error: message });
      failed++;
      outcomes.push({ reference, status: "retry: " + message.slice(0, 120) });
    }
  }

  return reply(200, { ok: true, due: due.length, completed, failed, outcomes });
});
