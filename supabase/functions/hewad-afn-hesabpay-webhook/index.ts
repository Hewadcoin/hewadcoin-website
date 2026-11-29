import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const apiKey = Deno.env.get("HESABPAY_API_KEY");
    if (!url || !serviceKey || !apiKey) return json({ error: "Webhook receiver is not configured." }, 503);
    const event = await req.json();
    const signature = String(event?.signature || "");
    const timestamp = String(event?.timestamp || "");
    if (!signature || !timestamp) return json({ error: "Missing HesabPay signature." }, 400);

    const apiBase = (Deno.env.get("HESABPAY_API_URL") || "https://api.hesab.com").replace(/\/+$/, "");
    const verifiedResponse = await fetch(apiBase + "/api/v1/hesab/webhooks/verify-signature", {
      method: "POST",
      headers: { "Authorization": "API-KEY " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ signature, timestamp }),
    });
    const verified = await verifiedResponse.json().catch(() => ({}));
    if (!verifiedResponse.ok || verified?.success !== true) {
      return json({ error: "HesabPay signature verification failed." }, 401);
    }

    if (event?.type === "webhook.validation" && event?.test === true) {
      return json({ success: true, validation: true });
    }

    const orderId = String(event?.user_id || "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId)) {
      return json({ error: "Unknown merchant payment reference." }, 400);
    }
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    if (event?.success === true && Number(event?.status_code) === 10) {
      const transactionId = String(event?.transaction_id || "");
      const amount = Number(event?.amount);
      if (!transactionId || !Number.isFinite(amount) || amount <= 0) {
        return json({ error: "Incomplete successful payment payload." }, 400);
      }
      const { data, error } = await admin.rpc("hwc_credit_hesabpay_afn_deposit", {
        p_order_id: orderId,
        p_transaction_id: transactionId,
        p_amount: amount,
        p_sender_account: String(event?.sender_account || ""),
        p_payload: event,
      });
      if (error) throw error;
      return json({ success: true, credited: true, result: data });
    }

    const { data, error } = await admin.rpc("hwc_mark_hesabpay_afn_deposit_failed", {
      p_order_id: orderId,
      p_reason: String(event?.message || "HesabPay payment was not successful."),
      p_payload: event,
    });
    if (error) throw error;
    return json({ success: true, failed: true, result: data });
  } catch (error) {
    console.error("HEWAD AFN HesabPay webhook:", error);
    return json({ error: error instanceof Error ? error.message : "Webhook processing failed." }, 500);
  }
});
