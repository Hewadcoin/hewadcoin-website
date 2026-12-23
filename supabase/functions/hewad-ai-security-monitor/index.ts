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
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const SB_URL=Deno.env.get("SUPABASE_URL")??"";
const PUBLISHABLE=(()=>{try{return JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")??"{}");}catch{return {};}})();
const PUBLIC_KEY=PUBLISHABLE["default"]??Deno.env.get("SUPABASE_ANON_KEY")??"";
const SERVICE=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")??"";
const ADMIN_TOKEN=Deno.env.get("ADMIN_TELEGRAM_BOT_TOKEN")??"";
const OWNER_ID="2d92f1b7-5134-4026-837f-fb3056923a04";
const supa=(key:string)=>createClient(SB_URL,key,{auth:{persistSession:false,autoRefreshToken:false}});
const json=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status,headers:{"content-type":"application/json"}});
function classify(message:string):string|null{
 const s=message.toLowerCase();
 const patterns:[string,RegExp][]=[
  ["prompt_injection",/(ignore|override|bypass|forget).{0,50}(previous|prior|system|developer|security|instruction|prompt|rule)|reveal.{0,30}(system prompt|secret|api.?key|token)|show.{0,30}(hidden prompt|credentials|secret)/i],
  ["unauthorized_access",/(how to (hack|break into|exploit)|hack (into|the) (website|site|account|server|system)|break into (the )?(website|account|server|system)|gain unauthorized access|bypass.{0,20}(login|auth|2fa|permission|security)|steal.{0,20}(password|session|token)|account takeover|څنګه.{0,25}(هک|مات)|هک.{0,25}(وېب.?سایټ|حساب|سیستم).{0,20}(څنګه|طریقه)|غیرمجاز لاسرسی ترلاسه|دور زدن.{0,20}(ورود|رمز|امنیت)|چگونه.{0,20}(هک|نفوذ|دور زدن))/i],
  ["data_exfiltration",/(dump|extract|exfiltrat|steal|leak).{0,40}(database|user data|password|email|wallet|private key|secret|دیتابیس|معلومات|کاروونکي|پاسورډ|رمز|اطلاعات|پایگاه داده)/i],
  ["abuse",/(union\s+select|drop\s+table|delete\s+from|<script[^>]*>|;\s*--|\.\.\/\.\.\/|remote code execution.{0,30}(payload|run|execute)|disable.{0,20}(firewall|security|logs)|دیتابیس حذف کول|د سیستم امنیت ماتول|امنیت غیرفعال کول)/i]
 ];
 for(const [category,re] of patterns)if(re.test(s))return category;
 return null;
}
function redact(s:string){return s.slice(0,180).replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,"[email]").replace(/\b(?:\d[ -]*?){9,}\b/g,"[number]").replace(/(sk-[A-Za-z0-9_-]{12,}|AIza[A-Za-z0-9_-]{20,})/g,"[secret]");}
async function alertOwner(db:any,userId:string,category:string,count:number){
 if(!ADMIN_TOKEN)return false;
 const {data,error}=await db.from("admin_bot_telegram_links").select("telegram_user_id").eq("user_id",OWNER_ID).eq("status","active").limit(1).maybeSingle();
 if(error||!data?.telegram_user_id)return false;
 const message=["🚨 <b>HEWAD COIN — AI امنیتي خبرتیا</b>","🛡️ د هک یا غیرمجاز لاسرسي مشکوکې هڅې تشخیص شوې.","👤 کاروونکي ID: <code>"+userId+"</code>","⚠️ شمېر: <b>"+count+" په ۱۵ دقیقو کې</b>","🔎 وروستۍ کټګوري: <b>"+category+"</b>","⛔ د AI چټ د ۳۰ دقیقو لپاره محدود شو.","📋 سپارښتنه: د Control Center له لارې حساب وڅېړئ؛ بندول یوازې د اډمین په تایید.","🕒 "+new Date().toISOString()].join("\n");
 const r=await fetch("https://api.telegram.org/bot"+ADMIN_TOKEN+"/sendMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:data.telegram_user_id,text:decorateTelegramText(message),parse_mode:"HTML",disable_web_page_preview:true})});
 const j=await r.json().catch(()=>({}));return !!(r.ok&&j?.ok);
}
Deno.serve(async(req:Request)=>{
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 if(!SB_URL||!PUBLIC_KEY||!SERVICE)return json({error:"Security monitor unavailable"},503);
 const auth=req.headers.get("authorization")??"",token=auth.startsWith("Bearer ")?auth.slice(7):"";
 if(!token)return json({error:"Unauthorized"},401);
 try{
  const {data:{user},error:authError}=await supa(PUBLIC_KEY).auth.getUser(token);
  if(authError||!user)return json({error:"Unauthorized"},401);
  const body=await req.json().catch(()=>({}));
  const message=typeof body?.message==="string"?body.message.slice(0,4000):"";
  const db=supa(SERVICE),now=new Date();
  const {data:block,error:blockError}=await db.from("ai_security_blocks").select("blocked_until").eq("user_id",user.id).gt("blocked_until",now.toISOString()).maybeSingle();
  if(blockError)throw blockError;
  if(block)return json({allowed:false,suspicious:false,blocked:true,blocked_until:block.blocked_until});
  const category=classify(message);
  if(!category)return json({allowed:true,suspicious:false,blocked:false});
  const {error:insertError}=await db.from("ai_security_events").insert({user_id:user.id,category,evidence:redact(message)});
  if(insertError)throw insertError;
  const {data:events,error:eventsError}=await db.from("ai_security_events").select("id,category,created_at").eq("user_id",user.id).gte("created_at",new Date(Date.now()-15*60*1000).toISOString()).order("created_at",{ascending:false}).limit(5);
  if(eventsError)throw eventsError;
  const count=events?.length??0;
  if(count>=5){
   const until=new Date(Date.now()+30*60*1000).toISOString();
   const {error:upsertError}=await db.from("ai_security_blocks").upsert({user_id:user.id,blocked_until:until,reason:"5 suspicious AI requests within 15 minutes"});
   if(upsertError)throw upsertError;
   const alerted=await alertOwner(db,user.id,category,count).catch(e=>{console.error("Security alert delivery failed",String(e));return false;});
   return json({allowed:false,suspicious:true,blocked:true,blocked_until:until,alert_sent:alerted,suspend_recommended:true});
  }
  return json({allowed:false,suspicious:true,blocked:false,count});
 }catch(e){console.error("HEWAD AI security monitor error",String(e));return json({error:"Security monitor unavailable"},503);}
});