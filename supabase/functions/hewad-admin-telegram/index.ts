import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const TOKEN=Deno.env.get("ADMIN_TELEGRAM_BOT_TOKEN")??"";
const SECRET=Deno.env.get("ADMIN_TELEGRAM_WEBHOOK_SECRET")??"";
const SB_URL=Deno.env.get("SUPABASE_URL")??"";
const SERVICE=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")??"";
const BOT="Hewadcoincontrolbot";
const API=TOKEN?"https://api.telegram.org/bot"+TOKEN:"";
const reply=(x:unknown,s=200)=>new Response(JSON.stringify(x),{status:s,headers:{"content-type":"application/json"}});
async function tg(method:string,body:unknown={}){const r=await fetch(API+"/"+method,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});const d=await r.json();if(!r.ok||!d.ok)throw new Error(d.description??"Telegram API error");return d;}
async function rpc(name:string,args:Record<string,unknown>){const r=await fetch(SB_URL+"/rest/v1/rpc/"+name,{method:"POST",headers:{"content-type":"application/json",apikey:SERVICE,authorization:"Bearer "+SERVICE},body:JSON.stringify(args)});const t=await r.text();if(!r.ok)throw new Error("Secure database request failed");return t?JSON.parse(t):null;}
async function rest(path:string){const r=await fetch(SB_URL+"/rest/v1/"+path,{headers:{apikey:SERVICE,authorization:"Bearer "+SERVICE}});if(!r.ok)throw new Error("Database read failed");return await r.json();}
async function send(chat:number,text:string){await tg("sendMessage",{chat_id:chat,text,disable_web_page_preview:true});}
async function setup(){
 const me=await tg("getMe");if((me.result?.username??"").toLowerCase()!==BOT.toLowerCase())throw new Error("Wrong bot token");
 await tg("setMyCommands",{commands:[{command:"start",description:"د اډمین بوټ پیل"},{command:"status",description:"د اتصال حالت"},{command:"help",description:"لارښوونې"}]});
 const webhook=SB_URL+"/functions/v1/hewad-admin-telegram";
 await tg("setWebhook",{url:webhook,secret_token:SECRET,allowed_updates:["message"],drop_pending_updates:false});
 const info=await tg("getWebhookInfo");return{username:me.result.username,webhook:info.result.url,pending_updates:info.result.pending_update_count??0};
}
Deno.serve(async(req:Request)=>{
 try{
  if(!TOKEN||!SECRET||!SB_URL||!SERVICE)return reply({ready:false},503);
  if(req.method==="GET"){const u=new URL(req.url);if(u.searchParams.get("setup")==="1")return reply(await setup());return reply({ready:true,mode:"owner_approved_admin_notifications"});}
  if(req.method!=="POST")return reply({ok:true});
  if(req.headers.get("x-telegram-bot-api-secret-token")!==SECRET)return reply({error:"Unauthorized"},401);
  const update=await req.json(),msg=update?.message,chat=msg?.chat,from=msg?.from,text=typeof msg?.text==="string"?msg.text.trim():"";
  if(!from?.id||chat?.type!=="private"||!text)return reply({ok:true});
  const code=text.match(/^(?:\/connect(?:@Hewadcoincontrolbot)?\s+)?([0-9]{10})$/i);
  if(code){
   const r=await rpc("hewad_bot_submit_connection",{p_bot_key:"control",p_code:code[1],p_telegram_user_id:from.id,p_telegram_username:from.username??null,p_telegram_first_name:from.first_name??null,p_telegram_last_name:from.last_name??null});
   if(r?.status==="active"&&r?.owner){await send(chat.id,"✅ د HEWAD COIN Control Bot د مالک اتصال فعال شو.");}
   else{
    await send(chat.id,"🕓 د Control Bot د اډمین اتصال غوښتنه ثبت شوه. د مالک تر تایید مخکې لاسرسی نه لرئ.");
    const owner=await rest("hewad_bot_telegram_links?bot_key=eq.control&user_id=eq.2d92f1b7-5134-4026-837f-fb3056923a04&status=eq.active&select=telegram_user_id&limit=1");
    if(Array.isArray(owner)&&owner[0]?.telegram_user_id)await send(Number(owner[0].telegram_user_id),"🔔 د Control Bot نوې اډمین غوښتنه ثبت شوه. په وېب‌سایټ کې Control Center → Bot Management → Approve Bot ته لاړ شئ.");
   }
   return reply({ok:true});
  }
  const access=await rpc("hewad_bot_check_access",{p_bot_key:"control",p_telegram_user_id:from.id});
  if(/^\/(start|help)(@Hewadcoincontrolbot)?$/i.test(text)){
   await send(chat.id,access?.active?"✅ اتصال فعال دی. دا بوټ د HEWAD COIN اداري خبرتیاوې درلېږي.":"🔐 د اډمین اتصال لپاره د مالک له خوا جوړ شوی ۱۰ عددي کوډ راولېږئ. کوډ یوازې یو ځل او د یوې دقیقې لپاره اعتبار لري.");
   return reply({ok:true});
  }
  if(/^\/status(@Hewadcoincontrolbot)?$/i.test(text)){await send(chat.id,access?.active?"✅ Control Bot اتصال فعال دی.":"🔒 لا مو د مالک له خوا تایید شوی اتصال نشته.");return reply({ok:true});}
  if(!access?.active)await send(chat.id,"⛔ دا Telegram حساب د Control Bot لپاره تایید شوی نه دی. له مالک څخه ۱۰ عددي کوډ وغواړئ.");
  else await send(chat.id,"🔔 دا بوټ د خبرتیاوو او د اتصال حالت لپاره دی. د راپورونو او مجازو غیرمالي اداري کارونو لپاره HEWAD AI Bot وکاروئ. مالي عملیات د بوټونو له لارې بند دي.");
  return reply({ok:true});
 }catch(e){console.error("HEWAD Control Bot error",String(e));return reply({ok:false,error:"Internal error"},500);}
});