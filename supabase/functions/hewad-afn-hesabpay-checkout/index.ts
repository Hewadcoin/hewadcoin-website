import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    if (!token) return json({ error: "Please sign in first." }, 401);
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const apiKey = Deno.env.get("HESABPAY_API_KEY");
    if (!url || !serviceKey) return json({ error: "AFN payment service is not configured." }, 503);
    if (!apiKey) return json({ error: "HesabPay merchant API key is not configured yet." }, 503);

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: auth, error: authError } = await admin.auth.getUser(token);
    if (authError || !auth.user) return json({ error: "Your session is invalid. Please sign in again." }, 401);
    const user = auth.user;
    const body = await req.json().catch(() => ({}));
    const amount = Math.round(Number(body?.amount) * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0 || amount > 999999.99) {
      return json({ error: "Enter a valid AFN amount." }, 400);
    }

    const [{ data: profile, error: profileError }, { data: policy, error: policyError }] = await Promise.all([
      admin.from("profiles").select("kyc_status,account_status").eq("id", user.id).maybeSingle(),
      admin.from("afn_wallet_policy_settings").select("*").eq("id", true).maybeSingle(),
    ]);
    if (profileError) throw profileError;
    if (policyError) throw policyError;
    if (!profile || profile.account_status !== "active" || profile.kyc_status !== "approved") {
      return json({ error: "An active account with approved KYC is required for AFN deposits." }, 403);
    }
    if (!policy || !policy.deposit_enabled) return json({ error: "AFN deposits are temporarily unavailable." }, 403);
    if (amount < Number(policy.deposit_min_amount || 0)) {
      return json({ error: "Minimum AFN deposit is " + policy.deposit_min_amount + " AFN." }, 400);
    }
    if (Number(policy.deposit_max_amount || 0) > 0 && amount > Number(policy.deposit_max_amount)) {
      return json({ error: "Maximum AFN deposit per request is " + policy.deposit_max_amount + " AFN." }, 400);
    }
    if (Number(policy.deposit_max_24h_amount || 0) > 0) {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { data: recent, error: recentError } = await admin.from("afn_wallet_deposits")
        .select("amount").eq("user_id", user.id).in("status", ["pending", "paid"]).gte("created_at", since);
      if (recentError) throw recentError;
      const used = (recent || []).reduce((sum: number, row: { amount: number | string }) => sum + Number(row.amount || 0), 0);
      if (used + amount > Number(policy.deposit_max_24h_amount)) {
        return json({ error: "Rolling 24-hour AFN deposit limit exceeded." }, 400);
      }
    }

    const successUrl = Deno.env.get("HESABPAY_SUCCESS_URL");
    const failureUrl = Deno.env.get("HESABPAY_FAILURE_URL");
    if (!successUrl || !failureUrl) {
      return json({ error: "Set HESABPAY_SUCCESS_URL and HESABPAY_FAILURE_URL in Supabase Edge Function secrets before enabling checkout." }, 503);
    }
    const { data: order, error: orderError } = await admin.from("afn_wallet_deposits")
      .insert({ user_id: user.id, amount, status: "pending" })
      .select("id,amount,expires_at").single();
    if (orderError) throw orderError;

    const apiBase = (Deno.env.get("HESABPAY_API_URL") || "https://api.hesab.com").replace(/\/+$/, "");
    const response = await fetch(apiBase + "/api/v1/payment/create-session", {
      method: "POST",
      headers: { "Authorization": "API-KEY " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        email: user.email || undefined,
        user_id: order.id,
        items: [{ id: order.id, name: "HEWAD COIN AFN Wallet Deposit", price: amount }],
        redirect_success_url: successUrl,
        redirect_failure_url: failureUrl,
      }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload?.success !== true || typeof payload?.url !== "string") {
      await admin.from("afn_wallet_deposits").update({
        status: "failed",
        failure_reason: String(payload?.message || payload?.detail || "HesabPay session creation failed.").slice(0, 500),
      }).eq("id", order.id).eq("status", "pending");
      return json({ error: payload?.message || payload?.detail || "HesabPay could not create a payment session." }, 502);
    }
    const { error: saveError } = await admin.from("afn_wallet_deposits").update({
      provider_session_id: payload.session_id || null,
      checkout_url: payload.url,
      expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    }).eq("id", order.id);
    if (saveError) throw saveError;
    return json({ success: true, order_id: order.id, checkout_url: payload.url, expires_at: order.expires_at });
  } catch (error) {
    console.error("HEWAD AFN HesabPay checkout:", error);
    return json({ error: error instanceof Error ? error.message : "Could not start HesabPay checkout." }, 500);
  }
});
