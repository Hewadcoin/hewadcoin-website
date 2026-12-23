import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") ?? "";
const API = TOKEN ? "https://api.telegram.org/bot" + TOKEN : "";

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const esc = (value: unknown) => String(value ?? "—").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]!));

const fmt = (value: unknown) => {
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  return Number.isFinite(n) ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 8 }).format(n) : esc(value);
};

const asset = (value: unknown) => {
  const v = String(value ?? "—").toUpperCase();
  return v === "USD" ? "USDT" : v === "HDC" ? "HEWAD COIN (HDC)" : v;
};

const date = (value: unknown, language: string) => {
  if (!value) return "—";
  const d = new Date(String(value));
  if (!Number.isFinite(d.getTime())) return esc(value);
  const locale = language === "fa" ? "fa-AF" : language === "ar" ? "ar" : language === "en" ? "en-GB" : "ps-AF";
  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kabul"
    }).format(d);
  } catch {
    return d.toISOString();
  }
};

const words: Record<string, Record<string, string>> = {
  ps: {
    depositPending: "⏳ ډیپازېټ په انتظار کې",
    depositCompleted: "✅ ډیپازېټ بشپړ شو",
    depositRejected: "❌ ډیپازېټ رد شو",
    withdrawalRequested: "📤 د ویډرا غوښتنه ثبت شوه",
    withdrawalCompleted: "✅ ویډرا بشپړ شو",
    withdrawalRejected: "❌ د ویډرا غوښتنه رد شوه",
    withdrawalMethod: "د ویډرا طریقه", binanceAccountName: "د Binance اکاونټ نوم", binanceId: "Binance ID",
    transferSent: "📤 کوین ولېږل شو",
    transferReceived: "📥 کوین ترلاسه شو",
    convertCompleted: "💱 د کوین تبدیل بشپړ شو",
    amount: "مقدار", coin: "کوین", network: "شبکه", txid: "TXID",
    previous: "پخوانی بیلانس", next: "نوی بیلانس", status: "حالت",
    date: "نېټه او وخت", reason: "د رد دلیل", address: "والټ ادرس",
    fee: "فیس", sender: "لېږونکی", receiver: "ترلاسه کوونکی",
    emailCode: "ایمیل / ریفرل کوډ", fromCoin: "له کوین", sent: "لېږل شوی مقدار",
    toCoin: "تر کوین", received: "ترلاسه شوی مقدار", rate: "د تبدیل نرخ",
    pending: "په انتظار کې", completed: "بشپړ", rejected: "رد شوی"
  },
  fa: {
    depositPending: "⏳ واریز در انتظار است",
    depositCompleted: "✅ واریز تکمیل شد",
    depositRejected: "❌ واریز رد شد",
    withdrawalRequested: "📤 درخواست برداشت ثبت شد",
    withdrawalCompleted: "✅ برداشت تکمیل شد",
    withdrawalRejected: "❌ درخواست برداشت رد شد",
    withdrawalMethod: "روش برداشت", binanceAccountName: "نام حساب Binance", binanceId: "شناسه Binance",
    transferSent: "📤 کوین ارسال شد",
    transferReceived: "📥 کوین دریافت شد",
    convertCompleted: "💱 تبدیل کوین تکمیل شد",
    amount: "مقدار", coin: "کوین", network: "شبکه", txid: "TXID",
    previous: "موجودی قبلی", next: "موجودی جدید", status: "وضعیت",
    date: "تاریخ و زمان", reason: "دلیل رد", address: "آدرس والت",
    fee: "فیس", sender: "فرستنده", receiver: "دریافت‌کننده",
    emailCode: "ایمیل / کد دعوت", fromCoin: "از کوین", sent: "مقدار ارسال‌شده",
    toCoin: "به کوین", received: "مقدار دریافت‌شده", rate: "نرخ تبدیل",
    pending: "در انتظار", completed: "تکمیل شد", rejected: "رد شد"
  },
  en: {
    depositPending: "⏳ Deposit Pending",
    depositCompleted: "✅ Deposit Completed",
    depositRejected: "❌ Deposit Rejected",
    withdrawalRequested: "📤 Withdrawal Request Submitted",
    withdrawalCompleted: "✅ Withdrawal Completed",
    withdrawalRejected: "❌ Withdrawal Rejected",
    withdrawalMethod: "Withdrawal Method", binanceAccountName: "Binance Account Name", binanceId: "Binance ID",
    transferSent: "📤 Transfer Sent",
    transferReceived: "📥 Transfer Received",
    convertCompleted: "💱 Conversion Completed",
    amount: "Amount", coin: "Coin", network: "Network", txid: "TXID",
    previous: "Previous Balance", next: "New Balance", status: "Status",
    date: "Date & Time", reason: "Rejection Reason", address: "Wallet Address",
    fee: "Fee", sender: "Sender", receiver: "Receiver",
    emailCode: "Email / Referral Code", fromCoin: "From Coin", sent: "Sent Amount",
    toCoin: "To Coin", received: "Received Amount", rate: "Exchange Rate",
    pending: "Pending", completed: "Completed", rejected: "Rejected"
  },
  ar: {
    depositPending: "⏳ الإيداع قيد الانتظار",
    depositCompleted: "✅ اكتمل الإيداع",
    depositRejected: "❌ تم رفض الإيداع",
    withdrawalRequested: "📤 تم تسجيل طلب السحب",
    withdrawalCompleted: "✅ اكتمل السحب",
    withdrawalRejected: "❌ تم رفض طلب السحب",
    withdrawalMethod: "طريقة السحب", binanceAccountName: "اسم حساب Binance", binanceId: "معرّف Binance",
    transferSent: "📤 تم إرسال التحويل",
    transferReceived: "📥 تم استلام التحويل",
    convertCompleted: "💱 اكتمل تحويل العملة",
    amount: "المبلغ", coin: "العملة", network: "الشبكة", txid: "TXID",
    previous: "الرصيد السابق", next: "الرصيد الجديد", status: "الحالة",
    date: "التاريخ والوقت", reason: "سبب الرفض", address: "عنوان المحفظة",
    fee: "الرسوم", sender: "المرسل", receiver: "المستلم",
    emailCode: "البريد الإلكتروني / رمز الإحالة", fromCoin: "من العملة", sent: "المبلغ المرسل",
    toCoin: "إلى العملة", received: "المبلغ المستلم", rate: "سعر التحويل",
    pending: "قيد الانتظار", completed: "مكتمل", rejected: "مرفوض"
  }
};

function line(label: string, value: unknown) {
  return "• <b>" + esc(label) + ":</b> " + esc(value ?? "—");
}

async function counterpartyDetails(db: any, userId: string) {
  const [profile, auth] = await Promise.all([
    db.from("profiles").select("first_name,last_name,username,referral_code").eq("id", userId).maybeSingle(),
    db.auth.admin.getUserById(userId)
  ]);
  const p = profile.data ?? {};
  const name = [p.first_name, p.last_name].filter(Boolean).join(" ") || p.username || "—";
  return { name, identifier: auth.data?.user?.email || p.referral_code || "—" };
}

function render(eventType: string, payload: any, t: Record<string, string>, language: string, counterparty?: { name: string; identifier: string }) {
  const rows: string[] = [];
  const add = (label: string, value: unknown) => rows.push(line(label, value));
  let title = "";

  switch (eventType) {
    case "deposit_pending":
      title = t.depositPending;
      add(t.amount, fmt(payload.amount) + " " + asset(payload.coin));
      add(t.coin, asset(payload.coin));
      add(t.network, payload.network);
      add(t.txid, payload.txid);
      add(t.status, t.pending);
      break;
    case "deposit_completed":
      title = t.depositCompleted;
      add(t.amount, fmt(payload.amount) + " " + asset(payload.coin));
      add(t.coin, asset(payload.coin));
      add(t.network, payload.network);
      add(t.txid, payload.txid);
      add(t.previous, fmt(payload.previous_balance) + " " + asset(payload.coin));
      add(t.next, fmt(payload.new_balance) + " " + asset(payload.coin));
      add(t.status, t.completed);
      break;
    case "deposit_rejected":
      title = t.depositRejected;
      add(t.amount, fmt(payload.amount) + " " + asset(payload.coin));
      add(t.coin, asset(payload.coin));
      add(t.network, payload.network);
      if (payload.txid) add(t.txid, payload.txid);
      if (payload.reason) add(t.reason, payload.reason);
      add(t.status, t.rejected);
      break;
    case "withdrawal_requested":
      title = t.withdrawalRequested;
      add(t.amount, fmt(payload.amount) + " " + asset(payload.coin));
      add(t.coin, asset(payload.coin));
      add(t.withdrawalMethod, payload.withdrawal_method === "BINANCE_UID" ? "Binance ID" : payload.withdrawal_method);
      add(t.network, payload.network);
      if (payload.withdrawal_method === "BINANCE_UID") {
        add(t.binanceAccountName, payload.binance_account_name);
        add(t.binanceId, payload.binance_uid ?? payload.destination);
      } else {
        add(t.address, payload.destination);
      }
      add(t.status, t.pending);
      break;
    case "withdrawal_completed":
      title = t.withdrawalCompleted;
      add(t.amount, fmt(payload.amount) + " " + asset(payload.coin));
      add(t.coin, asset(payload.coin));
      add(t.withdrawalMethod, payload.withdrawal_method === "BINANCE_UID" ? "Binance ID" : payload.withdrawal_method);
      add(t.network, payload.network);
      if (payload.withdrawal_method === "BINANCE_UID") {
        add(t.binanceAccountName, payload.binance_account_name);
        add(t.binanceId, payload.binance_uid ?? payload.destination);
      } else {
        add(t.address, payload.destination);
      }
      add(t.fee, fmt(payload.fee) + " " + asset(payload.coin));
      add(t.previous, fmt(payload.previous_balance) + " " + asset(payload.coin));
      add(t.next, fmt(payload.new_balance) + " " + asset(payload.coin));
      add(t.status, t.completed);
      break;
    case "withdrawal_rejected":
      title = t.withdrawalRejected;
      add(t.amount, fmt(payload.amount) + " " + asset(payload.coin));
      add(t.coin, asset(payload.coin));
      add(t.withdrawalMethod, payload.withdrawal_method === "BINANCE_UID" ? "Binance ID" : payload.withdrawal_method);
      add(t.network, payload.network);
      if (payload.withdrawal_method === "BINANCE_UID") {
        add(t.binanceAccountName, payload.binance_account_name);
        add(t.binanceId, payload.binance_uid ?? payload.destination);
      } else {
        add(t.address, payload.destination);
      }
      if (payload.reason) add(t.reason, payload.reason);
      add(t.status, t.rejected);
      break;
    case "transfer_sent":
      title = t.transferSent;
      add(t.receiver, counterparty?.name ?? "—");
      add(t.amount, fmt(payload.amount) + " HDC");
      add(t.coin, "HEWAD COIN (HDC)");
      add(t.emailCode, counterparty?.identifier ?? "—");
      add(t.fee, fmt(payload.fee) + " HDC");
      add(t.previous, fmt(payload.previous_balance) + " HDC");
      add(t.next, fmt(payload.new_balance) + " HDC");
      add(t.status, t.completed);
      break;
    case "transfer_received":
      title = t.transferReceived;
      add(t.sender, counterparty?.name ?? "—");
      add(t.amount, fmt(payload.amount) + " HDC");
      add(t.coin, "HEWAD COIN (HDC)");
      add(t.emailCode, counterparty?.identifier ?? "—");
      add(t.previous, fmt(payload.previous_balance) + " HDC");
      add(t.next, fmt(payload.new_balance) + " HDC");
      add(t.status, t.completed);
      break;
    case "convert_completed":
      title = t.convertCompleted;
      add(t.fromCoin, asset(payload.from_coin));
      add(t.sent, fmt(payload.sent_amount) + " " + asset(payload.from_coin));
      add(t.toCoin, asset(payload.to_coin));
      add(t.received, fmt(payload.received_amount) + " " + asset(payload.to_coin));
      add(t.rate, fmt(payload.exchange_rate));
      add(t.fee, fmt(payload.fee) + " " + asset(payload.from_coin));
      add(t.previous, fmt(payload.previous_from_balance) + " " + asset(payload.from_coin));
      add(t.next, fmt(payload.new_from_balance) + " " + asset(payload.from_coin));
      add(t.previous, fmt(payload.previous_to_balance) + " " + asset(payload.to_coin));
      add(t.next, fmt(payload.new_to_balance) + " " + asset(payload.to_coin));
      add(t.status, t.completed);
      break;
    default:
      throw new Error("Unsupported transaction notification type.");
  }

  rows.push(line(t.date, date(payload.created_at, language)));
  return "<b>💎 HEWAD COIN</b>\n━━━━━━━━━━━━━━━━━━\n<b>" + esc(title) + "</b>\n\n" + rows.join("\n\n") + "\n\n━━━━━━━━━━━━━━━━━━";
}

async function sendTelegram(chatId: string, text: string) {
  const response = await fetch(API + "/sendMessage", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true
    })
  });
  let body: any = null;
  try { body = await response.json(); } catch { /* response outcome is unknown */ }
  return { response, body };
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return reply({ error: "POST required" }, 405);
  if (!URL || !SERVICE_KEY || !TOKEN) return reply({ error: "Notification service is not configured." }, 503);

  const secret = req.headers.get("x-admin-notify-secret") ?? "";
  if (secret.length < 32) return reply({ error: "Unauthorized." }, 401);

  const db = createClient(URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: valid, error: authError } = await db.rpc("admin_bot_verify_notification_secret", { p_secret: secret });
  if (authError || valid !== true) return reply({ error: "Unauthorized." }, 401);

  try {
    const body = await req.json().catch(() => ({}));
    if (body.mode !== "drain") return reply({ error: "Unsupported request." }, 400);

    const [settingsResult, claimedResult] = await Promise.all([
      db.from("hewad_bot_control_settings").select("bot_enabled,service_flags").eq("id", true).maybeSingle(),
      db.rpc("hwc_claim_telegram_transaction_notifications", { p_limit: 25 })
    ]);
    if (settingsResult.error) throw settingsResult.error;
    if (claimedResult.error) throw claimedResult.error;

    const settings = settingsResult.data ?? { bot_enabled: true, service_flags: {} };
    const items = claimedResult.data ?? [];
    let sent = 0, skipped = 0, failed = 0, uncertain = 0;

    for (const item of items) {
      try {
        // Deposit Pending is an internal processing state, not a user notification.
        if (item.event_type === "deposit_pending") {
          await db.rpc("hwc_finish_telegram_transaction_notification", {
            p_id: item.id, p_result: "skipped",
            p_error: "Deposit Pending notifications are disabled by product requirement."
          });
          skipped++;
          continue;
        }

        if (!settings.bot_enabled) {
          await db.rpc("hwc_finish_telegram_transaction_notification", {
            p_id: item.id, p_result: "skipped", p_error: "Telegram bot or transaction service is disabled."
          });
          skipped++;
          continue;
        }

        const linkResult = await db.from("telegram_account_links")
          .select("telegram_user_id,language").eq("user_id", item.user_id).maybeSingle();
        if (linkResult.error) throw linkResult.error;

        const link = linkResult.data;
        if (!link?.telegram_user_id) {
          await db.rpc("hwc_finish_telegram_transaction_notification", {
            p_id: item.id, p_result: "skipped", p_error: "Telegram account is not linked."
          });
          skipped++;
          continue;
        }

        const blockedResult = await db.from("hewad_bot_recipients")
          .select("is_blocked").eq("telegram_user_id", link.telegram_user_id).maybeSingle();
        if (blockedResult.error) throw blockedResult.error;
        if (blockedResult.data?.is_blocked === true) {
          await db.rpc("hwc_finish_telegram_transaction_notification", {
            p_id: item.id, p_result: "skipped", p_error: "Telegram delivery is blocked for this recipient."
          });
          skipped++;
          continue;
        }

        const language = ["ps", "fa", "en", "ar"].includes(String(link.language)) ? String(link.language) : "ps";
        const t = words[language];
        let counterparty;
        if (item.event_type === "transfer_sent" || item.event_type === "transfer_received") {
          counterparty = await counterpartyDetails(db, String(item.payload.counterparty_user_id));
        }

        const message = render(item.event_type, item.payload ?? {}, t, language, counterparty);
        const result = await sendTelegram(String(link.telegram_user_id), message);

        if (!result.response.ok || result.body?.ok !== true) {
          if (result.body?.ok === false && Number(result.body?.error_code) === 429) {
            const retryAfter = Number(result.body?.parameters?.retry_after ?? 60);
            await db.rpc("hwc_finish_telegram_transaction_notification", {
              p_id: item.id, p_result: "retry", p_error: result.body?.description ?? "Telegram rate limit.",
              p_retry_after_seconds: retryAfter
            });
          } else if (result.body?.ok === false) {
            await db.rpc("hwc_finish_telegram_transaction_notification", {
              p_id: item.id, p_result: "failed", p_error: result.body?.description ?? "Telegram rejected the message."
            });
          } else {
            await db.rpc("hwc_finish_telegram_transaction_notification", {
              p_id: item.id, p_result: "uncertain", p_error: "Telegram response was incomplete; automatic resend blocked."
            });
            uncertain++;
            continue;
          }
          failed++;
          continue;
        }

        await db.rpc("hwc_finish_telegram_transaction_notification", {
          p_id: item.id, p_result: "sent", p_message_id: result.body.result?.message_id ?? null
        });
        sent++;
      } catch (error) {
        await db.rpc("hwc_finish_telegram_transaction_notification", {
          p_id: item.id, p_result: "uncertain",
          p_error: error instanceof Error ? error.message : "Notification delivery outcome is unknown."
        }).catch(() => null);
        uncertain++;
      }
    }

    return reply({ ok: true, processed: items.length, sent, skipped, failed, uncertain });
  } catch (error) {
    console.error("Telegram transaction notification worker failed:", error);
    return reply({ error: "Notification worker failed." }, 500);
  }
});
