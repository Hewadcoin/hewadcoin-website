import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL") || "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") || "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: cors });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed." });
  if (!URL || !ANON || !SERVICE) return reply(500, { error: "Account deletion service is not configured." });

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const jwt = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!jwt) return reply(401, { error: "Sign in again before continuing." });

    const userClient = createClient(URL, ANON, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: currentData, error: currentError } = await userClient.auth.getUser(jwt);
    if (currentError || !currentData.user) return reply(401, { error: "Your session is not valid. Sign in again." });

    const body = await req.json().catch(() => ({}));
    const email = String(body.email || "").trim().toLowerCase();
    const otp = String(body.otp || "").trim();
    const password = String(body.password || "");
    const currentEmail = String(currentData.user.email || "").trim().toLowerCase();

    if (!email || email !== currentEmail) return reply(400, { error: "Enter the verified email address on this account." });
    if (!/^\d{6,8}$/.test(otp)) return reply(400, { error: "Enter the email verification code." });
    if (password.length < 1) return reply(400, { error: "Enter your current password." });

    const verificationClient = createClient(URL, ANON, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: otpData, error: otpError } = await verificationClient.auth.verifyOtp({
      email,
      token: otp,
      type: "email",
    });
    if (otpError || !otpData.user || otpData.user.id !== currentData.user.id) {
      return reply(400, { error: "The email code is invalid, expired, or belongs to another account." });
    }

    const passwordClient = createClient(URL, ANON, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: passwordData, error: passwordError } = await passwordClient.auth.signInWithPassword({
      email,
      password,
    });
    if (passwordError || !passwordData.user || passwordData.user.id !== currentData.user.id) {
      return reply(400, { error: "The current password is incorrect." });
    }

    const admin = createClient(URL, SERVICE, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: requestData, error: requestError } = await admin.rpc(
      "hwc_account_deletion_create_request",
      { p_user_id: currentData.user.id },
    );
    if (requestError) {
      const message = requestError.message || "Could not register the deletion request.";
      return reply(400, { error: message });
    }

    return reply(200, { ok: true, request: requestData });
  } catch (_error) {
    return reply(500, { error: "The deletion request could not be completed. Please try again." });
  }
});
