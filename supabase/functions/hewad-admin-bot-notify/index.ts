import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const TOKEN = Deno.env.get("ADMIN_TELEGRAM_BOT_TOKEN") ?? "";
const URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const API = TOKEN ? "https://api.telegram.org/bot" + TOKEN : "";

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const esc = (v: unknown) => String(v ?? "—").replace(/[&<>"]/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"
}[c]!));

async function rpc(name: string, args: Record<string, unknown>) {
  const r = await fetch(URL + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: { "content-type": "application/json", apikey: SERVICE_KEY, authorization: "Bearer " + SERVICE_KEY },
    body: JSON.stringify(args)
  });
  const body = await r.text();
  if (!r.ok) throw new Error("RPC " + name + " failed: " + r.status);
  return body ? JSON.parse(body) : null;
}

async function rest(path: string) {
  const r = await fetch(URL + "/rest/v1/" + path, {
    headers: { apikey: SERVICE_KEY, authorization: "Bearer " + SERVICE_KEY, accept: "application/json" }
  });
  if (!r.ok) throw new Error("Database read failed: " + r.status);
  return await r.json();
}

function decorateTelegramMarkup(value: any): any {
  if (Array.isArray(value)) return value.map(decorateTelegramMarkup);
  if (!value || typeof value !== "object") return value;
  const out: any = {};
  for (const [key, item] of Object.entries(value)) out[key] = key === "text" && typeof item === "string" ? decorateTelegramText(item, "🔘 ") : decorateTelegramMarkup(item);
  return out;
}

async function tg(method: string, body: unknown = {}) {
  const payload: any = { ...(body as any ?? {}) };
  if (typeof payload.text === "string") payload.text = decorateTelegramText(payload.text);
  if (typeof payload.caption === "string") payload.caption = decorateTelegramText(payload.caption);
  if (payload.reply_markup) payload.reply_markup = decorateTelegramMarkup(payload.reply_markup);
  const response = await fetch(API + "/" + method, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload)
  });
  const result = await response.json();
  if (!response.ok || !result?.ok) throw new Error(result?.description ?? ("Telegram API error: " + response.status));
  return result;
}

async function signedObjectUrl(bucket: string, path: string) {
  if (!path || path.startsWith("/") || path.includes("..")) return null;
  const r = await fetch(URL + "/storage/v1/object/sign/" + encodeURIComponent(bucket) + "/" +
    path.split("/").map(encodeURIComponent).join("/"), {
    method: "POST",
    headers: { "content-type": "application/json", apikey: SERVICE_KEY, authorization: "Bearer " + SERVICE_KEY },
    body: JSON.stringify({ expiresIn: 300 })
  });
  if (!r.ok) {
    console.error("Signed storage URL could not be created", bucket);
    return null;
  }
  const data = await r.json();
  const value = data.signedURL ?? data.signedUrl ?? null;
  if (!value) return null;
  return value.startsWith("http") ? value : URL + "/storage/v1" + (value.startsWith("/") ? value : "/" + value);
}

async function userDetails(userId: string) {
  if (!userId) return "<b>Hewad:</b> —\n<b>Email:</b> —";
  let profile: any = {};
  let email = "—";
  try {
    const rows = await rest("profiles?id=eq." + encodeURIComponent(userId) +
      "&select=first_name,last_name,username");
    profile = Array.isArray(rows) ? (rows[0] ?? {}) : {};
  } catch {}
  try {
    const r = await fetch(URL + "/auth/v1/admin/users/" + encodeURIComponent(userId), {
      headers: { apikey: SERVICE_KEY, authorization: "Bearer " + SERVICE_KEY }
    });
    if (r.ok) { const u = await r.json(); email = u.email ?? "—"; }
  } catch {}
  const name = profile.username || [profile.first_name, profile.last_name].filter(Boolean).join(" ") || "—";
  return "<b>Hewad:</b> " + esc(name) + "\n<b>Email:</b> " + esc(email);
}


async function transferUserDetails(userId: string) {
  if (!userId) return { name: "—", email: "—" };
  let profile: any = {};
  let email = "—";
  try {
    const rows = await rest("profiles?id=eq." + encodeURIComponent(userId) +
      "&select=first_name,last_name,username");
    profile = Array.isArray(rows) ? (rows[0] ?? {}) : {};
  } catch {}
  try {
    const r = await fetch(URL + "/auth/v1/admin/users/" + encodeURIComponent(userId), {
      headers: { apikey: SERVICE_KEY, authorization: "Bearer " + SERVICE_KEY }
    });
    if (r.ok) { const u = await r.json(); email = u.email ?? "—"; }
  } catch {}
  return {
    name: profile.username || [profile.first_name, profile.last_name].filter(Boolean).join(" ") || "—",
    email
  };
}

async function buildMessage(event: any): Promise<any | null> {
  const row = event.record ?? {};
  const old = event.old_record ?? {};
  const table = event.table;
  const status = row.status ?? "—";
  const user = row.user_id ? await userDetails(String(row.user_id)) : "";

  if (table === "admin_activity_logs" && event.type === "INSERT") {
    const actorName = String(row.actor_name ?? "Administrator");
    const actorEmail = String(row.actor_email ?? "—");
    const actorRole = String(row.actor_role ?? "Admin");
    const actorCountry = String(row.actor_country ?? "");
    const targetName = String(row.target_name ?? "");
    const targetEmail = String(row.target_email ?? "");
    const path = [row.section, row.subsection].filter(Boolean).join("  ›  ") || "Admin Control";
    const amountLine = row.amount !== null && row.amount !== undefined
      ? "💰 <b>Amount:</b> " + esc(row.amount) + (row.asset ? " " + esc(row.asset) : "")
      : "";
    const before = row.before_value && Object.keys(row.before_value).length
      ? JSON.stringify(row.before_value) : "";
    const after = row.after_value && Object.keys(row.after_value).length
      ? JSON.stringify(row.after_value) : "";
    const details = row.details && typeof row.details === "object" ? row.details : {};
    const safeDetailKeys = ["reason", "admin_note", "old_rate", "new_rate", "feature", "old_status", "new_status"];
    const detailLines = safeDetailKeys
      .filter((key) => details[key] !== undefined && details[key] !== null && String(details[key]).length)
      .map((key) => "🔎 <b>" + esc(key.replace(/_/g, " ")) + ":</b> " + esc(details[key]));
    const lines = [
      "🛡️ <b>ADMIN CONTROL ACTIVITY</b>",
      "",
      "👤 <b>Admin Name:</b> " + esc(actorName),
      "📧 <b>Admin Email:</b> " + esc(actorEmail),
      "🔐 <b>Admin Role:</b> " + esc(actorRole),
      ...(actorCountry ? ["🌍 <b>Admin Country:</b> " + esc(actorCountry)] : []),
      "",
      "⚙️ <b>Operation:</b> " + esc(row.operation),
      "📍 <b>Process Path:</b> " + esc(path),
      ...(row.summary ? ["📝 <b>Action Details:</b> " + esc(row.summary)] : []),
      ...(targetName || targetEmail ? ["🎯 <b>Target Member:</b> " + esc(targetName || "—"), "📨 <b>Member Email:</b> " + esc(targetEmail || "—")] : []),
      ...(amountLine ? [amountLine] : []),
      ...(before ? ["⬅️ <b>Before:</b> " + esc(before)] : []),
      ...(after ? ["➡️ <b>After:</b> " + esc(after)] : []),
      "📊 <b>Status:</b> " + esc(row.status ?? "completed"),
      ...(row.result ? ["✅ <b>Result:</b> " + esc(row.result)] : []),
      ...detailLines,
      "",
      "🕒 <b>Date / Time:</b> " + esc(row.created_at)
    ];
    return {
      permission: "dashboard",
      text: lines.join("\n"),
      keyboard: undefined
    };
  }

  if (table === "support_tickets" && event.type === "INSERT") {
    return {
      permission: "user_management",
      text: "<b>New Website Support Ticket</b>\\n\\n<b>Subject:</b> " + esc(row.subject) +
        "\\n<b>Category:</b> " + esc(row.category) +
        "\\n<b>Message:</b> " + esc(row.message) + "\\n\\n" + user,
      keyboard: { inline_keyboard: [[
        { text: "Reply", callback_data: "support:reply:" + row.id },
        { text: "Reject", callback_data: "support:reject:" + row.id }
      ]] }
    };
  }

  if (table === "support_messages" && event.type === "INSERT" && row.sender_role === "member") {
    const who = await userDetails(String(row.sender_id));
    const media = row.attachment_path ? {
      bucket: "support-attachments",
      path: String(row.attachment_path),
      mime: String(row.attachment_mime_type ?? "")
    } : null;
    return {
      permission: "user_management",
      text: "<b>New Website Support Message</b>\\n\\n<b>Message:</b> " + esc(row.message) +
        "\\n\\n" + who,
      keyboard: { inline_keyboard: [[
        { text: "Reply", callback_data: "support:reply:" + row.ticket_id },
        { text: "Reject", callback_data: "support:reject:" + row.ticket_id }
      ]] },
      media
    };
  }

  if (table === "afn_hdc_deposit_requests") {
    if (event.type === "UPDATE" && old.status === row.status) return null;
    const isPending = status === "pending";
    const title = event.type === "INSERT" ? "New AFN Deposit Request" :
      status === "approved" ? "AFN Deposit Approved" :
      status === "rejected" ? "AFN Deposit Rejected" : "AFN Deposit Status Updated";
    const keyboard = isPending ? { inline_keyboard: [[
      { text: "Approve", callback_data: "afn:approve:" + row.id },
      { text: "Reject", callback_data: "afn:reject:" + row.id }
    ]] } : undefined;
    return {
      permission: "deposit_management",
      text: "<b>" + title + "</b>\n\n<b>Amount:</b> " + esc(row.amount_afn) + " AFN" +
        "\n<b>Fee:</b> " + esc(row.fee_afn) + " AFN" +
        "\n<b>Net Amount:</b> " + esc(row.net_amount_afn) + " AFN" +
        "\n<b>HDC Rate:</b> " + esc(row.hdc_rate_afn) + " AFN" +
        "\n<b>HDC Credit:</b> " + esc(row.hdc_amount) + " HDC" +
        "\n<b>Payment Method:</b> " + esc(row.payment_method) +
        "\n<b>Recipient Account:</b> " + esc(row.recipient_number) +
        "\n<b>Transaction ID:</b> " + esc(row.transaction_id) +
        "\n<b>Status:</b> " + esc(status) +
        "\n<b>Submitted:</b> " + esc(row.created_at) +
        "\n\n" + user,
      keyboard,
      media: row.receipt_path ? {
        bucket: "afn-hdc-deposit-proofs",
        path: String(row.receipt_path),
        mime: "image/*"
      } : null
    };
  }

  if (table === "withdrawal_requests") {
    const isNew = event.type === "INSERT";
    const title = isNew ? "New Withdrawal Request" : status === "approved" ? "Withdrawal Approved" :
      status === "rejected" ? "Withdrawal Rejected" : status === "completed" ? "Withdrawal Completed" : "Withdrawal Status Updated";
    return { permission: "withdraw_management", text:
      "<b>" + title + "</b>\\n\\n<b>Amount:</b> " + esc(row.amount) + " " + esc(row.asset) +
      "\\n<b>Network:</b> " + esc(row.network) +
      "\\n<b>Destination:</b> <code>" + esc(row.destination) + "</code>" +
      "\\n<b>Withdrawal Method:</b> " + esc(row.withdrawal_method) +
      "\\n<b>Fee:</b> " + esc(row.fee_amount) + " " + esc(row.asset) +
      "\\n<b>Net Amount:</b> " + esc(row.net_amount) + " " + esc(row.asset) +
      "\\n<b>Status:</b> " + esc(status) + "\\n<b>Submitted:</b> " + esc(row.created_at) +
      (row.reviewed_at ? "\\n<b>Reviewed At:</b> " + esc(row.reviewed_at) : "") + "\\n\\n" + user };
  }

  if (table === "deposit_requests") {
    // Only USDT deposits are reported by the Control Bot. The website's
    // deposit flow remains automatic; this notification has no approval actions.
    const asset = String(row.asset ?? "").trim().toUpperCase();
    if (asset !== "USDT") return null;

    const title = event.type === "INSERT" ? "USDT Deposit Received" :
      status === "approved" ? "USDT Deposit Credited" :
      status === "rejected" ? "USDT Deposit Rejected" :
      "USDT Deposit Status Updated";
    const details = [
      "<b>Amount:</b> " + esc(row.amount) + " USDT",
      "<b>Network:</b> " + esc(row.network),
      "<b>Deposit Account:</b> <code>" + esc(row.deposit_address) + "</code>",
      "<b>Transaction ID:</b> <code>" + esc(row.reference) + "</code>",
      "<b>Payment Method:</b> " + esc(row.payment_method),
      "<b>Confirmations:</b> " + esc(row.confirmations),
      "<b>Status:</b> " + esc(status),
      ...(row.credited_at ? ["<b>Credited At:</b> " + esc(row.credited_at)] : []),
      "<b>Submitted:</b> " + esc(row.created_at),
      "",
      user
    ].filter((line, index, lines) => line !== "" || (index > 0 && lines[index - 1] !== ""));
    return {
      permission: "deposit_management",
      text: "<b>" + title + "</b>\n\n" + details.join("\n"),
      keyboard: undefined
    };
  }

  if (table === "kyc_applications") {
    const title = event.type === "INSERT" ? "New KYC Application" : status === "approved" ? "KYC Approved" :
      status === "rejected" ? "KYC Rejected" : "KYC Status Updated";
    const docs = [
      row.front_document_path ? { bucket: "kyc-documents", path: String(row.front_document_path), mime: "image/*" } : null,
      row.back_document_path ? { bucket: "kyc-documents", path: String(row.back_document_path), mime: "image/*" } : null,
      row.selfie_document_path ? { bucket: "kyc-documents", path: String(row.selfie_document_path), mime: "image/*" } : null
    ].filter(Boolean);
    return {
      permission: "kyc_management",
      text: "<b>" + title + "</b>\n\n<b>Document Type:</b> " + esc(row.document_type) +
        "\n<b>Country:</b> " + esc(row.country) +
        "\n<b>Province:</b> " + esc(row.province) +
        "\n<b>District:</b> " + esc(row.district) +
        "\n<b>Status:</b> " + esc(status) +
        (row.rejection_reason ? "\n<b>Rejection Reason:</b> " + esc(row.rejection_reason) : "") +
        "\n<b>Submitted:</b> " + esc(row.created_at) +
        (row.reviewed_at ? "\n<b>Reviewed At:</b> " + esc(row.reviewed_at) : "") + "\n\n" + user,
      keyboard: status === "pending" ? { inline_keyboard: [[
        { text: "Approve", callback_data: "kyc:approve:" + row.id },
        { text: "Reject", callback_data: "kyc:reject:" + row.id }
      ]] } : undefined,
      mediaItems: docs
    };
  }

  if (table === "wallet_transactions" && event.type === "INSERT" &&
      String(row.asset ?? "").toUpperCase() === "HDC" &&
      String(row.transaction_type ?? "").toLowerCase() === "credit" &&
      Number(row.amount) > 0 && row.created_by && row.reference) {
    // Notify only from the recipient credit row; the matching debit row is created in the same ledger transaction.
    const senderRows = await rest("wallet_transactions?reference=eq." + encodeURIComponent(String(row.reference)) +
      "&user_id=eq." + encodeURIComponent(String(row.created_by)) +
      "&asset=eq.HDC&transaction_type=eq.debit&select=id,user_id,amount,status,created_at&limit=1");
    const senderRow = Array.isArray(senderRows) ? senderRows[0] : null;
    if (!senderRow || Number(senderRow.amount) >= 0) return null;
    const [sender, recipient] = await Promise.all([
      transferUserDetails(String(senderRow.user_id)),
      transferUserDetails(String(row.user_id))
    ]);
    const gross = Math.abs(Number(senderRow.amount));
    const net = Number(row.amount);
    const fee = Math.max(0, gross - net);
    const complete = String(senderRow.status) === "completed" && String(row.status) === "completed";
    return {
      permission: "send_hdc",
      text: "<b>🪙 NEW COIN TRANSFER — INTERNAL LEDGER</b>\\n\\n" +
        "🟢 <b>Transfer Status:</b> " + (complete ? "COMPLETED" : esc(row.status)) + "\\n" +
        "🆔 <b>Internal Ledger Reference:</b> <code>" + esc(row.reference) + "</code>\\n" +
        "👤 <b>Sender:</b> " + esc(sender.name) + "\\n" +
        "📧 <b>Sender Email:</b> " + esc(sender.email) + "\\n" +
        "👤 <b>Recipient:</b> " + esc(recipient.name) + "\\n" +
        "📧 <b>Recipient Email:</b> " + esc(recipient.email) + "\\n" +
        "💰 <b>Gross Amount:</b> " + esc(gross.toFixed(8)) + " HDC\\n" +
        "💸 <b>Transfer Fee (1%):</b> " + esc(fee.toFixed(8)) + " HDC\\n" +
        "📥 <b>Recipient Received:</b> " + esc(net.toFixed(8)) + " HDC\\n" +
        "📅 <b>Date / Time:</b> " + esc(row.created_at) + "\\n" +
        "🔐 <b>Verification Type:</b> Supabase internal wallet ledger\\n" +
        "ℹ️ <b>Blockchain TXID:</b> Not applicable — this is an internal transfer.\\n" +
        "🌐 <a href=\"https://hewadcoin.github.io/hewadcoin-website/\">Open HEWAD COIN Website to review Transactions</a>",
      keyboard: undefined
    };
  }

  if (table === "staking_positions") {
    const isNew = event.type === "INSERT";
    const title = isNew ? "🆕 NEW POSITION CREATED — AUTOMATIC" :
      row.status === "completed" || row.status === "matured" ? "Staking Position Matured" :
      row.status === "unlocked" ? "Staking Position Unlocked" : "Staking Position Updated";
    return { permission: "staking_management", text:
      "<b>" + title + "</b>\\n\\n" +
      "⚙️ <b>Activation:</b> Automatic — no administrator approval required\\n" +
      "👤 <b>Member:</b> " + user + "\\n" +
      "🆔 <b>Position ID:</b> <code>" + esc(row.id) + "</code>\\n" +
      "📦 <b>Plan:</b> " + esc(row.plan_name) + "\\n" +
      "💰 <b>Principal:</b> " + esc(row.principal) + " " + esc(row.asset) + "\\n" +
      "📆 <b>Duration:</b> " + esc(row.duration_days) + " days\\n" +
      "📈 <b>APR:</b> " + esc(row.apr_percent) + "%\\n" +
      "🎁 <b>Expected Reward:</b> " + esc(row.expected_reward) + " " + esc(row.asset) + "\\n" +
      "🟢 <b>Status:</b> " + esc(row.status) + "\\n" +
      "🕒 <b>Started:</b> " + esc(row.started_at) + "\\n" +
      "🏁 <b>Matures:</b> " + esc(row.matures_at) };

  }

  if (table === "simple_referral_commissions" && event.type === "INSERT") {
    return { permission: "referral_management", text:
      "<b>New Referral Commission</b>\\n\\n<b>Level:</b> " + esc(row.level) +
      "\\n<b>Stake Amount:</b> " + esc(row.stake_amount) + " HDC" +
      "\\n<b>Commission:</b> " + esc(row.commission_amount) + " HDC" +
      "\\n\\n" + user };
  }

  return null;
}

function decorateTelegramText(value: string, fallback = "📝 ") {
  const lines = String(value ?? "").replace(/\r\n/g, "\n").split("\n");
  const emojiPattern = /(?:[#*0-9]\uFE0F?\u20E3|\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic}\uFE0F?)*)/gu;
  return lines.map((line) => {
    if (!line.trim() || /^\s*(━━━━━━━━|══════|[-=_]{4,})/.test(line)) return line;
    const s = line.replace(/<[^>]*>/g, "").toLowerCase();
    const matches = [...line.matchAll(emojiPattern)];
    if (matches.length) {
      let clean = line;
      for (let i = matches.length - 1; i >= 1; i--) {
        const m = matches[i];
        const start = m.index! > 0 && /\\s/.test(clean[m.index! - 1]) ? m.index! - 1 : m.index!;
        clean = clean.slice(0, start) + clean.slice(m.index! + m[0].length);
      }
      return clean;
    }
    const icon =
      /amount|مقدار|المبلغ|مبلغ|balance|بیلانس|موجودی|الرصيد/.test(s) ? "💰 " :
      /coin|کوین|عملة/.test(s) ? "🪙 " :
      /network|شبکه|الشبكة/.test(s) ? "🌐 " :
      /address|آدرس|ادرس/.test(s) ? "📬 " :
      /email|ایمیل|البريد/.test(s) ? "📧 " :
      /date|نېټه|تاریخ|التاريخ/.test(s) ? "📅 " :
      /time|وخت|زمان|الوقت/.test(s) ? "🕒 " :
      /status|حالت|وضعیت|الحالة/.test(s) ? "🟢 " :
      /fee|فیس|رسوم/.test(s) ? "💸 " :
      /position|پوزیشن|موقعیت/.test(s) ? "📈 " :
      /transaction|تراکنش|معامله/.test(s) ? "📜 " :
      /support|پشتیبانی|ملاتړ/.test(s) ? "🎧 " :
      /security|امنیت/.test(s) ? "🛡️ " :
      /error|خطا|تېروتنه|failed|rejected|رد/.test(s) ? "⚠️ " :
      /success|completed|approved|بریالیتوب|بشپړ|تأیید|تایید/.test(s) ? "✅ " :
      /help|راهنما|مرسته/.test(s) ? "ℹ️ " : fallback;
    return icon + line;
  }).join("\n");
}
function decorateTelegramMarkup(value: any): any {
  if (Array.isArray(value)) return value.map(decorateTelegramMarkup);
  if (!value || typeof value !== "object") return value;
  const out: any = {};
  for (const [key, item] of Object.entries(value)) {
    out[key] = key === "text" && typeof item === "string"
      ? decorateTelegramText(item, "🔘 ")
      : decorateTelegramMarkup(item);
  }
  return out;
}
async function deliver(notification: any, link: any) {
  notification.text = decorateTelegramText(String(notification.text ?? ""));
  const chatId = Number(link.telegram_user_id);
  if (Array.isArray(notification.mediaItems) && notification.mediaItems.length) {
    let first = true;
    for (const item of notification.mediaItems) {
      const url = await signedObjectUrl(item.bucket, item.path);
      if (!url) continue;
      await tg("sendPhoto", { chat_id: chatId, photo: url,
        ...(first ? { caption: notification.text, parse_mode: "HTML",
          ...(notification.keyboard ? { reply_markup: notification.keyboard } : {}) } : {}) });
      first = false;
    }
    if (first) await tg("sendMessage", { chat_id: chatId, text: notification.text,
      parse_mode: "HTML", disable_web_page_preview: true,
      ...(notification.keyboard ? { reply_markup: notification.keyboard } : {}) });
    return;
  }

  const mediaUrl = notification.media
    ? await signedObjectUrl(notification.media.bucket, notification.media.path)
    : null;

  if (mediaUrl) {
    const image = String(notification.media.mime ?? "").startsWith("image/") ||
      notification.media.bucket === "afn-hdc-deposit-proofs";
    const method = image ? "sendPhoto" : "sendDocument";
    const payload: any = { chat_id: chatId, caption: notification.text, parse_mode: "HTML" };
    payload[image ? "photo" : "document"] = mediaUrl;
    if (notification.keyboard) payload.reply_markup = notification.keyboard;
    await tg(method, payload);
  } else {
    await tg("sendMessage", {
      chat_id: chatId,
      text: notification.text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
      ...(notification.keyboard ? { reply_markup: notification.keyboard } : {})
    });
  }
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  if (!TOKEN || !URL || !SERVICE_KEY) return reply({ error: "Notification service is not configured" }, 503);
  const secret = req.headers.get("x-admin-notify-secret") ?? "";
  if (secret.length < 32) return reply({ error: "Unauthorized" }, 401);

  try {
    const valid = await rpc("admin_bot_verify_notification_secret", { p_secret: secret });
    if (valid !== true) return reply({ error: "Unauthorized" }, 401);

    const event = await req.json();
    const notification = await buildMessage(event);
    if (!notification) return reply({ ok: true, ignored: true });
    notification.text = String(notification.text ?? "");

    const targets = await rpc("admin_bot_notification_targets", {
      p_permission: notification.permission,
      p_owner_only: false
    });
    let delivered = 0;
    for (const link of targets ?? []) {
      try {
        await deliver(notification, link);
        delivered++;
      } catch (e) {
        console.error("Admin bot notification delivery failed", String(e));
      }
    }
    return reply({ ok: true, delivered });
  } catch (e) {
    console.error("Admin bot notification error", String(e));
    return reply({ error: "Notification delivery failed" }, 500);
  }
});
