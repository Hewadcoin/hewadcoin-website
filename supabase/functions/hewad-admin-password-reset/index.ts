import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigin = "https://hewadcoin.github.io";
const adminUserId = "752b5b84-b89b-4608-9146-85c8fbb4dc3d";
const adminEmail = "hewadcoin@gmail.com";
const attempts = new Map<string, { count: number; resetAt: number }>();
const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-admin-recovery-key",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
}
function equalSecret(a: string, b: string): boolean {
  const aa = new TextEncoder().encode(a), bb = new TextEncoder().encode(b);
  let diff = aa.length ^ bb.length;
  for (let i = 0; i < Math.max(aa.length, bb.length); i++) diff |= (aa[i] ?? 0) ^ (bb[i] ?? 0);
  return diff === 0;
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (req.headers.get("origin") !== allowedOrigin) return json({ error: "Request origin is not allowed." }, 403);

  const ip = req.headers.get("x-forwarded-for") ?? "unknown";
  const now = Date.now();
  const prior = attempts.get(ip);
  if (prior && prior.resetAt > now && prior.count >= 8) return json({ error: "Too many attempts. Please wait 15 minutes and try again." }, 429);
  if (!prior || prior.resetAt <= now) attempts.set(ip, { count: 1, resetAt: now + 900000 });
  else attempts.set(ip, { count: prior.count + 1, resetAt: prior.resetAt });

  const recoverySecret = Deno.env.get("HEWAD_ADMIN_RECOVERY_KEY") ?? "";
  const suppliedSecret = req.headers.get("x-admin-recovery-key") ?? "";
  if (recoverySecret.length < 40) return json({ error: "Admin recovery is not configured yet. Please contact the project owner." }, 503);
  if (!equalSecret(suppliedSecret, recoverySecret)) return json({ error: "The administrator recovery key is incorrect." }, 401);

  let body: { email?: unknown; password?: unknown };
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (email !== adminEmail || password.length < 8 || password.length > 128) return json({ error: "The administrator details or password are invalid." }, 400);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "The secure password service is not configured." }, 503);

  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const current = await admin.auth.admin.getUserById(adminUserId);
  if (current.error || !current.data.user || current.data.user.email?.toLowerCase() !== adminEmail) {
    console.error("Admin account verification failed:", current.error?.message ?? "Admin email does not match the fixed account ID");
    return json({ error: "The administrator account could not be verified." }, 500);
  }
  const updated = await admin.auth.admin.updateUserById(adminUserId, { password });
  if (updated.error || !updated.data.user) {
    console.error("Admin password reset failed:", updated.error?.message ?? "Unexpected account response");
    return json({ error: "The administrator password could not be updated." }, 500);
  }
  return json({ success: true });
});