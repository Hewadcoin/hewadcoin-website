import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const TOKEN = Deno.env.get("ADMIN_TELEGRAM_BOT_TOKEN") ?? "";
const SECRET = Deno.env.get("ADMIN_TELEGRAM_WEBHOOK_SECRET") ?? "";
const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const BOT = "Hewadcoincontrolbot";
const API = TOKEN ? "https://api.telegram.org/bot" + TOKEN : "";

const reply = (x: unknown, s = 200) =>
  new Response(JSON.stringify(x), { status: s, headers: { "content-type": "application/json" } });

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
  const r = await fetch(API + "/" + method, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload)
  });
  const d = await r.json();
  if (!r.ok || !d.ok) throw new Error(d.description ?? "Telegram API error");
  return d;
}

async function rpc(name: string, args: Record<string, unknown>) {
  const r = await fetch(SB_URL + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: { "content-type": "application/json", apikey: SERVICE, authorization: "Bearer " + SERVICE },
    body: JSON.stringify(args)
  });
  const t = await r.text();
  if (!r.ok) {
    let detail = "Secure database request failed";
    try { detail = JSON.parse(t)?.message ?? detail; } catch {}
    throw new Error(detail);
  }
  return t ? JSON.parse(t) : null;
}

async function rest(path: string) {
  const r = await fetch(SB_URL + "/rest/v1/" + path, {
    headers: { apikey: SERVICE, authorization: "Bearer " + SERVICE }
  });
  if (!r.ok) throw new Error("Database read failed");
  return await r.json();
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
async function send(chat: number, text: string, extra: Record<string, unknown> = {}) {
  await tg("sendMessage", { chat_id: chat, text: decorateTelegramText(text), disable_web_page_preview: true, ...extra });
}

async function answerCallback(id: string, text: string) {
  try { await tg("answerCallbackQuery", { callback_query_id: id, text, show_alert: false }); } catch {}
}

async function editKeyboard(chatId: number, messageId: number) {
  try { await tg("editMessageReplyMarkup", { chat_id: chatId, message_id: messageId, reply_markup: { inline_keyboard: [] } }); } catch {}
}

function hasPermission(access: any, permission: string) {
  return !!access?.active && Array.isArray(access.permissions) && access.permissions.includes(permission);
}

function validUuid(v: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
}

async function setup() {
  const me = await tg("getMe");
  if ((me.result?.username ?? "").toLowerCase() !== BOT.toLowerCase()) throw new Error("Wrong bot token");
  await tg("setMyCommands", { commands: [
    { command: "start", description: "د اډمین بوټ پیل" },
    { command: "status", description: "د اتصال حالت" },
    { command: "help", description: "لارښوونې" }
  ] });
  const webhook = SB_URL + "/functions/v1/hewad-admin-telegram";
  await tg("setWebhook", {
    url: webhook,
    secret_token: SECRET,
    allowed_updates: ["message", "callback_query"],
    drop_pending_updates: false
  });
  const info = await tg("getWebhookInfo");
  return { username: me.result.username, webhook: info.result.url,
    allowed_updates: info.result.allowed_updates, pending_updates: info.result.pending_update_count ?? 0 };
}

async function handleCallback(query: any) {
  const from = query.from;
  const msg = query.message;
  const chat = msg?.chat;
  const data = String(query.data ?? "");
  if (!from?.id || chat?.type !== "private" || !data) {
    await answerCallback(query.id, "Invalid action");
    return;
  }

  const access = await rpc("hewad_bot_check_access", {
    p_bot_key: "control", p_telegram_user_id: from.id
  });
  if (!access?.active) {
    await answerCallback(query.id, "Access denied");
    await send(chat.id, "⛔ دا Telegram حساب د Control Bot لپاره تایید شوی نه دی.");
    return;
  }

  let match = data.match(/^support:reply:([0-9a-f-]{36})$/i);
  if (match && validUuid(match[1])) {
    if (!hasPermission(access, "user_management")) {
      await answerCallback(query.id, "Permission denied");
      return;
    }
    await answerCallback(query.id, "Reply mode");
    await send(chat.id, "REPLY_TICKET:" + match[1] + "\nد دې Support غوښتنې ځواب ولیکئ او همدې پیغام ته Reply وکړئ.", {
      reply_markup: { force_reply: true, selective: true }
    });
    return;
  }

  match = data.match(/^support:reject:([0-9a-f-]{36})$/i);
  if (match && validUuid(match[1])) {
    await answerCallback(query.id, "Processing");
    const result = await rpc("hewad_bot_support_action", {
      p_telegram_user_id: from.id, p_ticket_id: match[1], p_action: "reject", p_message: null
    });
    await editKeyboard(chat.id, msg.message_id);
    await send(chat.id, "✅ Support غوښتنه وتړل شوه.\nTicket: " + match[1] +
      "\nحالت: " + String(result?.status ?? "closed"));
    return;
  }

  match = data.match(/^afn:(approve|reject):([0-9a-f-]{36})$/i);
  if (match && validUuid(match[2])) {
    await answerCallback(query.id, "Processing");
    const result = await rpc("hewad_bot_admin_review_afn_deposit", {
      p_telegram_user_id: from.id,
      p_request_id: match[2],
      p_decision: match[1],
      p_admin_note: null
    });
    await editKeyboard(chat.id, msg.message_id);
    const status = result?.status ?? (match[1] === "approve" ? "approved" : "rejected");
    const credit = Number(result?.credited_hdc ?? 0);
    await send(chat.id, (status === "approved" ? "✅ AFN Deposit تایید شو." : "❌ AFN Deposit رد شو.") +
      "\nغوښتنه: " + match[2] +
      (status === "approved" ? "\nکریډیټ شوی مقدار: " + credit + " HDC" : "") +
      "\nحالت: " + status);
    return;
  }

  match = data.match(/^kyc:approve:([0-9a-f-]{36})$/i);
  if (match && validUuid(match[1])) {
    if (!hasPermission(access, "kyc_management")) {
      await answerCallback(query.id, "Permission denied");
      return;
    }
    await answerCallback(query.id, "Processing");
    const result = await rpc("hewad_bot_admin_review_kyc", {
      p_telegram_user_id: from.id,
      p_request_id: match[1],
      p_decision: "approve",
      p_rejection_reason: null
    });
    await editKeyboard(chat.id, msg.message_id);
    await send(chat.id, "KYC application approved.\nStatus: " + String(result?.status ?? "approved"));
    return;
  }

  match = data.match(/^kyc:reject:([0-9a-f-]{36})$/i);
  if (match && validUuid(match[1])) {
    if (!hasPermission(access, "kyc_management")) {
      await answerCallback(query.id, "Permission denied");
      return;
    }
    await answerCallback(query.id, "Rejection reason required");
    await send(chat.id, "REJECT_KYC:" + match[1] + "\nReply to this message with the reason for rejecting this KYC application.", {
      reply_markup: { force_reply: true, selective: true }
    });
    return;
  }

  await answerCallback(query.id, "Unknown action");
}

async function handleMessage(msg: any) {
  const chat = msg?.chat;
  const from = msg?.from;
  const text = typeof msg?.text === "string" ? msg.text.trim() : "";
  if (!from?.id || !chat) return;

  if (chat.type === "group" || chat.type === "supergroup") {
    const registerCommand = /^\/setreportgroup(?:@Hewadcoincontrolbot)?(?:\s|$)/i;
    if (!registerCommand.test(text)) return;
    const access = await rpc("hewad_bot_check_access", {
      p_bot_key: "control", p_telegram_user_id: from.id
    });
    if (!access?.active || access.user_id !== "2d92f1b7-5134-4026-837f-fb3056923a04") {
      await send(chat.id, "⛔ یوازې Super Admin کولی شي دا ګروپ د اډمین راپورونو لپاره وصل کړي.");
      return;
    }
    await rpc("admin_bot_register_report_group", {
      p_telegram_user_id: from.id,
      p_chat_id: chat.id,
      p_chat_title: chat.title ?? null
    });
    await send(chat.id,
      "✅ <b>ADMIN REPORT GROUP CONNECTED</b>\\n" +
      "🛡️ د HEWAD COIN مهم اډمین عملیات به دې ګروپ ته هم راځي.\\n" +
      "🔒 عادي غړي فعالیتونه او شخصي لاګین معلومات نه لېږل کېږي.",
      { parse_mode: "HTML" }
    );
    return;
  }

  if (chat.type !== "private") return;

  const replyPrompt = msg.reply_to_message?.text ?? "";
  const replyMatch = String(replyPrompt).match(/^REPLY_TICKET:([0-9a-f-]{36})/i);
  if (replyMatch && validUuid(replyMatch[1]) && text) {
    const access = await rpc("hewad_bot_check_access", {
      p_bot_key: "control", p_telegram_user_id: from.id
    });
    if (!hasPermission(access, "user_management")) {
      await send(chat.id, "⛔ د Support ځواب لپاره User Management صلاحیت ته اړتیا ده.");
      return;
    }
    const result = await rpc("hewad_bot_support_action", {
      p_telegram_user_id: from.id,
      p_ticket_id: replyMatch[1],
      p_action: "reply",
      p_message: text
    });
    await send(chat.id, "✅ ځواب د وېب‌سایټ Support خبرو ته ولېږل شو.\nTicket: " +
      replyMatch[1] + "\nحالت: " + String(result?.status ?? "in_progress"));
    return;
  }

  const rejectPrompt = msg.reply_to_message?.text ?? "";
  const rejectMatch = String(rejectPrompt).match(/^REJECT_KYC:([0-9a-f-]{36})/i);
  if (rejectMatch && validUuid(rejectMatch[1]) && text) {
    const access = await rpc("hewad_bot_check_access", {
      p_bot_key: "control", p_telegram_user_id: from.id
    });
    if (!hasPermission(access, "kyc_management")) {
      await send(chat.id, "KYC review permission is required.");
      return;
    }
    const result = await rpc("hewad_bot_admin_review_kyc", {
      p_telegram_user_id: from.id,
      p_request_id: rejectMatch[1],
      p_decision: "reject",
      p_rejection_reason: text
    });
    await send(chat.id, "KYC application rejected.\nStatus: " + String(result?.status ?? "rejected"));
    return;
  }

  const code = text.match(/^(?:\/connect(?:@Hewadcoincontrolbot)?\s+)?([0-9]{10})$/i);
  if (code) {
    const r = await rpc("hewad_bot_submit_connection", {
      p_bot_key: "control", p_code: code[1], p_telegram_user_id: from.id,
      p_telegram_username: from.username ?? null,
      p_telegram_first_name: from.first_name ?? null,
      p_telegram_last_name: from.last_name ?? null
    });
    if (r?.status === "active" && r?.owner) {
      await send(chat.id, "✅ د HEWAD COIN Control Bot د مالک اتصال فعال شو.");
    } else {
      await send(chat.id, "🕓 د اډمین اتصال غوښتنه ثبت شوه. د مالک تر تایید مخکې لاسرسی نه لرئ.");
      const owner = await rest("hewad_bot_telegram_links?bot_key=eq.control&user_id=eq.2d92f1b7-5134-4026-837f-fb3056923a04&status=eq.active&select=telegram_user_id&limit=1");
      if (Array.isArray(owner) && owner[0]?.telegram_user_id) {
        await send(Number(owner[0].telegram_user_id),
          "🔔 د Control Bot نوې اډمین غوښتنه ثبت شوه. په وېب‌سایټ کې Control Center → Bot Management → Approve Bot ته لاړ شئ.");
      }
    }
    return;
  }

  const access = await rpc("hewad_bot_check_access", {
    p_bot_key: "control", p_telegram_user_id: from.id
  });
  if (/^\/(start|help)(@Hewadcoincontrolbot)?$/i.test(text)) {
    await send(chat.id, access?.active
      ? "✅ اتصال فعال دی. د Support او AFN Deposit مجاز عملیات د خبرتیاوو له تڼیو څخه ترسره کړئ."
      : "🔐 د اډمین اتصال لپاره د مالک له خوا جوړ شوی ۱۰ عددي کوډ راولېږئ. کوډ یوازې یو ځل او د یوې دقیقې لپاره اعتبار لري.");
    return;
  }
  if (/^\/status(@Hewadcoincontrolbot)?$/i.test(text)) {
    await send(chat.id, access?.active ? "✅ Control Bot اتصال فعال دی." : "🔒 لا مو د مالک له خوا تایید شوی اتصال نشته.");
    return;
  }
  if (!access?.active) {
    await send(chat.id, "⛔ دا Telegram حساب د Control Bot لپاره تایید شوی نه دی. له مالک څخه ۱۰ عددي کوډ وغواړئ.");
  } else {
    await send(chat.id, "🔔 له Support یا AFN Deposit خبرتیا سره موجودې تڼۍ وکاروئ. د نورو عملیاتو صلاحیتونه نه دي بدل شوي.");
  }
}

Deno.serve(async (req: Request) => {
  try {
    if (!TOKEN || !SECRET || !SB_URL || !SERVICE) return reply({ ready: false }, 503);
    if (req.method === "GET") {
      const u = new URL(req.url);
      if (u.searchParams.get("setup") === "1") return reply(await setup());
      return reply({ ready: true, mode: "approved_admin_control" });
    }
    if (req.method !== "POST") return reply({ ok: true });
    if (req.headers.get("x-telegram-bot-api-secret-token") !== SECRET) {
      return reply({ error: "Unauthorized" }, 401);
    }
    const update = await req.json();
    if (update?.callback_query) {
      await handleCallback(update.callback_query);
      return reply({ ok: true });
    }
    if (update?.message) {
      await handleMessage(update.message);
      return reply({ ok: true });
    }
    return reply({ ok: true });
  } catch (e) {
    console.error("HEWAD Control Bot error", String(e));
    return reply({ ok: false, error: "Internal error" }, 500);
  }
});
