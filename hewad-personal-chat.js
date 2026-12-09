/* HEWAD COIN — secure Personal Chat */
(function(){
'use strict';
if(window.__HWC_PERSONAL_CHAT__)return;
window.__HWC_PERSONAL_CHAT__=true;
const db=window.hwcSupabase||(typeof hwcSupabase!=='undefined'?hwcSupabase:null);
if(!db)return;
const $=id=>document.getElementById(id);
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const note=m=>typeof window.showNotice==='function'?window.showNotice(m):console.info(m);
const admin=()=>window.HEWAD_USER_ROLE==='admin';
const initials=v=>{const p=String(v||'H').trim().split(/\s+/);return (p.length>1?p[0][0]+p[p.length-1][0]:p[0].slice(0,1)).toUpperCase();};
const time=v=>v?new Date(v).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';
let me=null,selected=null,context='member',returnTo='list',profileReturn=null,channel=null,sending=false,avatarCache={},voiceRecorder=null,voiceChunks=[];
const style=document.createElement('style');style.id='hwc-personal-chat-style';
style.textContent='.hwc-pc-entry{grid-column:1/-1!important;width:100%!important}.hwc-pc-view{width:100%;min-height:60vh;color:#f4fff7}.hwc-pc-panel{border:1px solid #315e45;border-radius:18px;overflow:hidden;background:linear-gradient(145deg,#172b25,#0d1713);box-shadow:0 12px 28px #0004}.hwc-pc-heading{padding:16px;border-bottom:1px solid #ffffff18}.hwc-pc-heading h2{margin:0;color:#b9edcb;font-size:18px;font-weight:950;letter-spacing:.06em}.hwc-pc-heading p{margin:5px 0 0;color:#a8c7b3;font-size:11px}.hwc-pc-search{box-sizing:border-box;width:calc(100% - 24px);margin:12px;padding:12px 14px;border:1px solid #365b47;border-radius:999px;background:#0b1711;color:#fff;font-size:13px}.hwc-pc-list{display:flex;flex-direction:column}.hwc-pc-item{display:flex;align-items:center;gap:12px;width:100%;padding:13px 14px;border:0;border-bottom:1px solid #ffffff18;background:transparent;color:#f5fff8;text-align:left;cursor:pointer}.hwc-pc-avatar{width:48px;height:48px;flex:0 0 48px;display:grid;place-items:center;overflow:hidden;border-radius:50%;background:linear-gradient(145deg,#2e7551,#17452f);border:2px solid #6cc18e;color:#fff;font-size:16px;font-weight:900}.hwc-pc-avatar img{width:100%;height:100%;object-fit:cover}.hwc-pc-copy{flex:1;min-width:0}.hwc-pc-copy strong{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}.hwc-pc-copy small{display:block;margin-top:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#a9bdb0;font-size:11px}.hwc-pc-meta{display:flex;flex-direction:column;align-items:flex-end;gap:6px}.hwc-pc-time{color:#9aafa0;font-size:9px}.hwc-pc-unread{min-width:19px;height:19px;padding:0 5px;display:inline-flex;align-items:center;justify-content:center;border-radius:999px;background:#dc3545;color:#fff;font-size:10px;font-weight:950}.hwc-pc-empty{padding:28px 16px;text-align:center;color:#a8b9ad;font-size:12px}.hwc-pc-thread{display:flex;flex-direction:column;min-height:62vh}.hwc-pc-thread-head{display:flex;align-items:center;gap:10px;padding:12px;border-bottom:1px solid #ffffff18;background:#14281f}.hwc-pc-thread-head button{width:34px;height:34px;border:1px solid #42644e;border-radius:10px;background:#1c392b;color:#eafff0;font-size:21px}.hwc-pc-title{flex:1;min-width:0}.hwc-pc-title strong{display:block;color:#fff;font-size:13px}.hwc-pc-title small{display:block;margin-top:3px;color:#a8c7b3;font-size:10px}.hwc-pc-messages{display:flex;flex:1;flex-direction:column;gap:10px;min-height:280px;max-height:58vh;overflow:auto;padding:14px;background:radial-gradient(circle at 50% 0,#1a3025,#0d1712)}.hwc-pc-bubble{max-width:min(82%,440px);padding:10px 12px;border-radius:15px;background:#1b2b23;border:1px solid #314d3b;color:#f4fff7;font-size:12px;line-height:1.55;overflow-wrap:anywhere}.hwc-pc-bubble.mine{align-self:flex-end;background:#24563a;border-color:#3d855b}.hwc-pc-bubble.theirs{align-self:flex-start}.hwc-pc-bubble img{display:block;max-width:100%;max-height:260px;margin:7px 0;border-radius:10px}.hwc-pc-bubble time{display:block;margin-top:5px;text-align:right;color:#b2cdbb;font-size:9px}.hwc-pc-composer{display:flex;align-items:center;gap:8px;padding:10px;border-top:1px solid #ffffff18;background:#102019}.hwc-pc-composer input[type=text]{flex:1;min-width:0;padding:12px 14px;border:1px solid #365b47;border-radius:999px;background:#09140e;color:#fff;font-size:12px}.hwc-pc-composer label{display:grid;place-items:center;width:38px;height:38px;border:1px solid #42644e;border-radius:50%;background:#1c392b;color:#c9f3d6;font-size:19px}.hwc-pc-composer button{width:40px;height:40px;border:0;border-radius:50%;background:linear-gradient(145deg,#80d9a1,#26945b);color:#062514;font-size:18px}.hwc-pc-admin-layout{display:grid;grid-template-columns:minmax(220px,.82fr) minmax(0,1.5fr);gap:12px;padding:12px}.hwc-pc-admin-list,.hwc-pc-admin-chat{min-width:0;border:1px solid #314d3b;border-radius:14px;overflow:hidden;background:#0d1712}.hwc-pc-admin-list h3,.hwc-pc-admin-chat h3{margin:0;padding:12px;color:#c8efd4;font-size:12px;border-bottom:1px solid #314d3b}.hwc-pc-admin-chat .hwc-pc-thread{min-height:520px}.hwc-pc-hidden{display:none!important}@media(max-width:700px){.hwc-pc-admin-layout{grid-template-columns:1fr}.hwc-pc-admin-chat.hwc-pc-mobile-hide,.hwc-pc-admin-list.hwc-pc-mobile-hide{display:none}.hwc-pc-admin-chat .hwc-pc-thread{min-height:62vh}}body.theme-light .hwc-pc-panel,body.theme-light .hwc-pc-admin-list,body.theme-light .hwc-pc-admin-chat{background:linear-gradient(145deg,#fff,#f0f5f1);color:#17251b}body.theme-light .hwc-pc-heading h2,body.theme-light .hwc-pc-copy strong,body.theme-light .hwc-pc-title strong{color:#163d28}body.theme-light .hwc-pc-item{color:#17251b;border-bottom-color:#e1eae4}body.theme-light .hwc-pc-messages{background:#eaf1ec}body.theme-light .hwc-pc-bubble{background:#fff;color:#17251b;border-color:#dbe5dd}body.theme-light .hwc-pc-bubble.mine{background:#d4f2dd}body.theme-light .hwc-pc-composer,body.theme-light .hwc-pc-thread-head{background:#f5faf6}body.theme-light .hwc-pc-composer input[type=text],body.theme-light .hwc-pc-search{background:#fff;color:#17251b;border-color:#d2e0d6}';
document.head.appendChild(style);

function ensureViews(){
 const hub=$('supportHome')?.querySelector('.support-hub');
 if(hub&&!hub.querySelector('[data-hwc-personal-chat]')){
  const b=document.createElement('button');b.type='button';b.className='support-option hwc-pc-entry';b.setAttribute('data-hwc-personal-chat','1');
  b.hidden=false;
  b.innerHTML='<span class="support-option-icon">💬</span><span class="support-option-copy"><strong>Personal Chat</strong><small>Private conversations with Admin.</small></span><span class="support-option-arrow">›</span>';hub.appendChild(b);
 }
 const support=$('supportPage');
 if(support&&!$('hwcPersonalChatView')){
  const v=document.createElement('section');v.id='hwcPersonalChatView';v.className='support-view hwc-pc-view';v.hidden=true;
  v.innerHTML='<div class="hwc-pc-panel"><div class="hwc-pc-heading"><h2>PERSONAL CHAT</h2><p>Private conversations with Admin.</p></div><div id="hwcPcInbox"><input id="hwcPcSearch" class="hwc-pc-search" type="search" placeholder="Search conversations…"><div id="hwcPcList" class="hwc-pc-list"></div></div><div id="hwcPcMemberThread" class="hwc-pc-thread" hidden></div></div>';
  (support.querySelector('.support-shell')||support).appendChild(v);
 }
 const adminHome=$('adminSupportHome')?.querySelector('.support-admin-home');
 if(adminHome&&!adminHome.querySelector('[data-hwc-admin-personal-chat]')){
  const b=document.createElement('button');b.type='button';b.className='support-admin-choice';b.setAttribute('data-hwc-admin-personal-chat','1');
  b.innerHTML='<span class="support-option-icon">💬</span><span><strong>Personal Chat</strong><small>Open private member conversations and reply.</small></span>';adminHome.appendChild(b);
 }
 const panel=$('adminPanel');
 if(panel&&!$('hwcAdminPersonalChatView')){
  const v=document.createElement('section');v.id='hwcAdminPersonalChatView';v.className='admin-view hwc-pc-view';v.hidden=true;
  v.innerHTML='<div class="hwc-pc-panel"><div class="hwc-pc-heading"><button type="button" data-hwc-pc-admin-home style="margin-bottom:10px;padding:7px 11px;border:1px solid #42644e;border-radius:9px;background:#1c392b;color:#eafff0">‹ Support</button><h2>PERSONAL CHAT MANAGEMENT</h2><p>Private member conversations. Access is controlled by Support permissions.</p></div><div class="hwc-pc-admin-layout"><aside class="hwc-pc-admin-list" id="hwcPcAdminListPanel"><h3>MEMBER CONVERSATIONS</h3><input id="hwcPcAdminSearch" class="hwc-pc-search" type="search" placeholder="Search members…"><div id="hwcPcAdminList" class="hwc-pc-list"></div></aside><section class="hwc-pc-admin-chat" id="hwcPcAdminChatPanel"><h3 id="hwcPcAdminTitle">Select a member to read and reply.</h3><div id="hwcPcAdminThread" class="hwc-pc-thread"></div></section></div></div>';
  panel.appendChild(v);
 }
}
function refreshPersonalChatVisibility(){
 const button=document.querySelector('#supportHome [data-hwc-personal-chat]');
 if(button)button.hidden=false;
}
async function requireMemberKyc(){const u=me||await getUser();const r=await db.from('profiles').select('kyc_status').eq('id',u.id).maybeSingle();if(r.error)throw r.error;if(r.data?.kyc_status!=='approved')throw new Error('KYC approval is required to use Personal Chat.');}
 async function getUser(){const r=await db.auth.getUser();if(r.error)throw r.error;if(!r.data.user)throw new Error('Please sign in.');me=r.data.user;return me;}
async function ensureConversation(type,leaderId){
 const u=me||await getUser();
 let q=db.from('hwc_personal_conversations').select('id,conversation_type,member_id,leader_id,updated_at').eq('conversation_type',type).eq('member_id',u.id);
 if(type==='leader')q=q.eq('leader_id',leaderId);
 const found=await q.maybeSingle();if(found.error)throw found.error;if(found.data)return found.data;
 const ins=await db.from('hwc_personal_conversations').insert({conversation_type:type,member_id:u.id,leader_id:type==='leader'?leaderId:null}).select('id,conversation_type,member_id,leader_id,updated_at').single();
 if(!ins.error)return ins.data;
 if(ins.error.code==='23505'){const retry=await q.single();if(!retry.error)return retry.data;}
 throw ins.error;
}
async function signed(bucket,path){
 if(!path)return '';if(/^https?:\/\//i.test(String(path)))return String(path);
 const r=await db.storage.from(bucket).createSignedUrl(path,300);return r.error?'':(r.data?.signedUrl||'');
}
async function profiles(ids){
 const list=[...new Set(ids.filter(Boolean))];if(!list.length)return {};
 const r=await db.rpc('hwc_personal_chat_participant_profiles',{p_user_ids:list});if(r.error)throw r.error;
 const map={};(Array.isArray(r.data)?r.data:[]).forEach(p=>map[p.id]=p);return map;
}
function otherId(c,uid){return c.conversation_type==='admin'?null:(c.member_id===uid?c.leader_id:c.member_id);}
async function getRows(mode){
 const u=me||await getUser();let q=db.from('hwc_personal_conversations').select('id,conversation_type,member_id,leader_id,updated_at').order('updated_at',{ascending:false});
 q=mode==='admin'?q.eq('conversation_type','admin'):q.or('member_id.eq.'+u.id+',leader_id.eq.'+u.id);
 const r=await q;if(r.error)throw r.error;const cs=r.data||[];if(!cs.length)return [];
 const ids=cs.map(c=>c.id),otherIds=cs.map(c=>mode==='admin'?c.member_id:otherId(c,u.id)).filter(Boolean);
 const [mr,pm]=await Promise.all([
  db.from('hwc_personal_messages').select('id,conversation_id,sender_id,message,created_at,read_at,attachment_path,attachment_mime_type').in('conversation_id',ids).order('created_at',{ascending:false}).limit(1000),
  profiles(otherIds)
 ]);
 if(mr.error)throw mr.error;const last={},unread={},memberMessage={};
 (mr.data||[]).forEach(m=>{if(!last[m.conversation_id])last[m.conversation_id]=m;const conv=cs.find(x=>x.id===m.conversation_id);if(conv&&m.sender_id===conv.member_id)memberMessage[m.conversation_id]=true;if(m.sender_id!==u.id&&!m.read_at)unread[m.conversation_id]=(unread[m.conversation_id]||0)+1;});
 return cs.map(c=>{
  const oid=mode==='admin'?c.member_id:otherId(c,u.id),p=pm[oid];
  const name=c.conversation_type==='admin'&&mode!=='admin'?'HEWAD COIN Admin':([p?.first_name,p?.last_name].filter(Boolean).join(' ')||(c.conversation_type==='leader'?'Leader':'Member'));
  const m=last[c.id];return {...c,other_id:oid,name,avatar_url:p?.avatar_url||'',preview:m?(m.message||(m.attachment_mime_type?.startsWith('image/')?'Photo':'Attachment')):'Start your conversation',last_at:m?.created_at||c.updated_at,unread_count:unread[c.id]||0,has_member_message:!!memberMessage[c.id]};
 }).filter(row=>mode!=='admin'||row.has_member_message).sort((a,b)=>new Date(b.last_at||0)-new Date(a.last_at||0));
}
async function avatar(row,mode){
 if(row.conversation_type==='admin'&&mode!=='admin')return '<span class="hwc-pc-avatar" style="background:linear-gradient(145deg,#b78c2e,#604616);border-color:#e7c86f">H</span>';
 let url='';if(row.avatar_url){if(avatarCache[row.avatar_url])url=avatarCache[row.avatar_url];else{url=await signed('profile-photos',row.avatar_url);avatarCache[row.avatar_url]=url;}}
 return url?'<span class="hwc-pc-avatar"><img src="'+esc(url)+'" alt="'+esc(row.name)+'"></span>':'<span class="hwc-pc-avatar">'+esc(initials(row.name))+'</span>';
}
async function renderList(container,rows,mode){
 container.replaceChildren();if(!rows.length){const e=document.createElement('div');e.className='hwc-pc-empty';e.textContent='No conversations yet.';container.appendChild(e);return;}
 for(const row of rows){const b=document.createElement('button');b.type='button';b.className='hwc-pc-item';b.dataset.hwcPcOpen=row.id;b.dataset.hwcPcMode=mode;
  b.innerHTML=await avatar(row,mode)+'<span class="hwc-pc-copy"><strong>'+esc(row.name)+'</strong><small>'+esc(row.preview)+'</small></span><span class="hwc-pc-meta"><time class="hwc-pc-time">'+esc(time(row.last_at))+'</time>'+(row.unread_count?'<b class="hwc-pc-unread">'+row.unread_count+'</b>':'')+'</span>';
  container.appendChild(b);
 }
}
function showMemberView(){
 const p=$('supportPage');if(!p)return;
 document.querySelectorAll('#dashboard .dash-subpage').forEach(n=>n.classList.remove('active'));
 p.classList.add('active');if($('supportHome'))$('supportHome').hidden=true;if($('supportWebsiteView'))$('supportWebsiteView').hidden=true;
 $('hwcPersonalChatView').hidden=false;$('hwcPcInbox').hidden=false;$('hwcPcMemberThread').hidden=true;
}
async function loadMemberList(){
 await ensureConversation('admin');const rows=await getRows('member'),s=($('hwcPcSearch')?.value||'').toLowerCase().trim();
 await renderList($('hwcPcList'),rows.filter(x=>!s||x.name.toLowerCase().includes(s)||x.preview.toLowerCase().includes(s)),'member');
}
function threadHtml(c,mode){
 const n=c.name||(c.conversation_type==='admin'?'HEWAD COIN Admin':'Leader');
 const a=c.conversation_type==='admin'&&mode!=='admin'?'<span class="hwc-pc-avatar" style="background:linear-gradient(145deg,#b78c2e,#604616);border-color:#e7c86f">H</span>':'<span class="hwc-pc-avatar">'+esc(initials(n))+'</span>';
 return '<div class="hwc-pc-thread-head"><button type="button" data-hwc-pc-back aria-label="Back to conversations">‹</button>'+a+'<div class="hwc-pc-title"><strong>'+esc(n)+'</strong><small>'+ (c.conversation_type==='leader'?'Leader conversation':'Private conversation with Admin')+'</small></div></div><div class="hwc-pc-messages" id="hwcPcMessages"></div><form class="hwc-pc-composer" data-hwc-pc-send data-mode="'+mode+'" data-conversation="'+esc(c.id)+'"><label for="hwcPcFile">＋</label><input id="hwcPcFile" data-hwc-pc-file type="file" accept="image/jpeg,image/png,image/webp,audio/*" hidden><input type="text" data-hwc-pc-message maxlength="5000" placeholder="Write a message…" autocomplete="off"><button type="button" data-hwc-pc-record aria-label="Record voice">🎙</button><button type="submit">➤</button></form>';
}
async function renderMessages(rows){
 const box=$('hwcPcMessages');box.replaceChildren();if(!rows.length){const e=document.createElement('div');e.className='hwc-pc-empty';e.textContent='Start the conversation by sending a message.';box.appendChild(e);return;}
 let day='';
 for(const m of rows){const d=new Date(m.created_at).toLocaleDateString();if(day!==d){const tag=document.createElement('div');tag.className='hwc-pc-empty';tag.textContent=d;box.appendChild(tag);day=d;}
  const bubble=document.createElement('div');bubble.className='hwc-pc-bubble '+(m.sender_id===me.id?'mine':'theirs');
  if(m.message){const txt=document.createElement('div');txt.textContent=m.message;bubble.appendChild(txt);}
  if(m.attachment_path){const url=await signed('support-attachments',m.attachment_path);if(url&&m.attachment_mime_type?.startsWith('image/')){const img=document.createElement('img');img.src=url;img.alt=m.attachment_name||'Shared image';bubble.appendChild(img);}else if(url&&m.attachment_mime_type?.startsWith('audio/')){const audio=document.createElement('audio');audio.controls=true;audio.preload='metadata';audio.src=url;audio.style.maxWidth='100%';bubble.appendChild(audio);}}
  const t=document.createElement('time');t.textContent=time(m.created_at)+(m.sender_id===me.id?(m.read_at?' ✓✓':' ✓'):'');bubble.appendChild(t);box.appendChild(bubble);
 }
 box.scrollTop=box.scrollHeight;
}
async function openThread(c,mode){
 selected=c;context=mode;
 const box=mode==='admin'?$ ('hwcPcAdminThread'):$('hwcPcMemberThread');
 if(mode==='member'){$('hwcPcInbox').hidden=true;box.hidden=false;}else{$('hwcPcAdminListPanel').classList.add('hwc-pc-mobile-hide');$('hwcPcAdminChatPanel').classList.remove('hwc-pc-mobile-hide');$('hwcPcAdminTitle').textContent=c.name;}
 box.innerHTML=threadHtml(c,mode);
 const r=await db.from('hwc_personal_messages').select('id,sender_id,message,created_at,read_at,attachment_path,attachment_mime_type,attachment_name').eq('conversation_id',c.id).order('created_at',{ascending:true}).limit(500);
 if(r.error)throw r.error;await renderMessages(r.data||[]);
 const read=await db.from('hwc_personal_messages').update({read_at:new Date().toISOString()}).eq('conversation_id',c.id).neq('sender_id',me.id).is('read_at',null);
 if(read.error)console.warn('Personal Chat read receipt:',read.error.message);
}
async function openMemberInbox(){
 try{me=await getUser();selected=null;context='member';profileReturn=null;returnTo='list';showMemberView();await loadMemberList();startRealtime();}catch(e){note(e.message||'Personal Chat could not open.');}
}
async function openMemberChat(id){
 const rows=await getRows('member'),c=rows.find(x=>x.id===id);if(!c)throw new Error('Conversation is not available.');
 returnTo='list';await openThread(c,'member');
}
async function openLeaderChat(leaderId){
 me=await getUser();const c=await ensureConversation('leader',leaderId);const rows=await getRows('member');const full=rows.find(x=>x.id===c.id)||c;
 profileReturn=$('hewadProfileDetail');returnTo='profile';showMemberView();await openThread(full,'member');startRealtime();
}
async function loadAdminList(){
 if(!admin())throw new Error('Support administrator access is required.');
 const rows=await getRows('admin'),s=($('hwcPcAdminSearch')?.value||'').toLowerCase().trim();
 await renderList($('hwcPcAdminList'),rows.filter(x=>!s||x.name.toLowerCase().includes(s)||x.preview.toLowerCase().includes(s)),'admin');
}
function showAdminView(){
 const v=$('hwcAdminPersonalChatView');document.querySelectorAll('#adminPanel .admin-view').forEach(n=>{n.hidden=n!==v;n.style.display=n===v?'block':'none';});
}
async function openAdminInbox(){
 try{me=await getUser();if(!admin())throw new Error('Support administrator access is required.');selected=null;context='admin';showAdminView();$('hwcPcAdminListPanel').classList.remove('hwc-pc-mobile-hide');$('hwcPcAdminChatPanel').classList.remove('hwc-pc-mobile-hide');await loadAdminList();startRealtime();}catch(e){note(e.message||'Personal Chat management could not open.');}
}
async function openAdminChat(id){
 const rows=await getRows('admin'),c=rows.find(x=>x.id===id);if(!c)throw new Error('Conversation is not available.');await openThread(c,'admin');
}
async function upload(file,cid){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Choose a JPG, PNG or WEBP image.');
 if(!file.size||file.size>5242880)throw new Error('Image must be 5 MB or smaller.');
 const ext=(file.name.split('.').pop()||(audioType?'webm':'jpg')).toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,8);
 const path='personal-chat/'+cid+'/'+me.id+'/'+crypto.randomUUID()+'.'+ext;
 const r=await db.storage.from('support-attachments').upload(path,file,{contentType:file.type,upsert:false});if(r.error)throw r.error;return path;
}
async function send(form){
 if(sending)return;const input=form.querySelector('[data-hwc-pc-message]'),fileInput=form.querySelector('[data-hwc-pc-file]');
 const message=(input.value||'').trim(),file=fileInput.files&&fileInput.files[0];if(!message&&!file)return;
 sending=true;const btn=form.querySelector('button[type=submit]');if(btn)btn.disabled=true;
 try{
  let path=null;if(file)path=await upload(file,form.dataset.conversation);
  const r=await db.from('hwc_personal_messages').insert({conversation_id:form.dataset.conversation,sender_id:me.id,message:message||(file?(file.type.startsWith('audio/')?'Voice message':'Photo attachment'):null),attachment_path:path,attachment_mime_type:file?.type||null,attachment_name:file?.name||null,attachment_size_bytes:file?.size||null});
  if(r.error)throw r.error;input.value='';fileInput.value='';await refresh();
 }catch(e){note(e.message||'Message could not be sent.');}
 finally{sending=false;if(btn)btn.disabled=false;}
}
async function refresh(){
 if(!selected){if(context==='admin')await loadAdminList();else await loadMemberList();return;}
 const id=selected.id,mode=context,rows=await getRows(mode),c=rows.find(x=>x.id===id);
 if(c)await openThread(c,mode);else if(mode==='admin')await loadAdminList();else await loadMemberList();
}
function startRealtime(){
 if(!me||channel)return;
 channel=db.channel('hwc-personal-chat-'+me.id).on('postgres_changes',{event:'*',schema:'public',table:'hwc_personal_messages'},()=>refresh().catch(e=>console.warn('Personal Chat refresh:',e))).subscribe();
}
function backThread(){
 selected=null;
 if(context==='admin'){$('hwcPcAdminListPanel').classList.remove('hwc-pc-mobile-hide');$('hwcPcAdminChatPanel').classList.remove('hwc-pc-mobile-hide');$('hwcPcAdminThread').replaceChildren();$('hwcPcAdminTitle').textContent='Select a member to read and reply.';loadAdminList().catch(e=>note(e.message));return;}
 if(returnTo==='profile'){const v=$('hwcPersonalChatView');if(v)v.hidden=true;$('supportPage').classList.remove('active');if(profileReturn){profileReturn.classList.add('active');profileReturn.scrollTop=0;profileReturn=null;}return;}
 $('hwcPcInbox').hidden=false;$('hwcPcMemberThread').hidden=true;loadMemberList().catch(e=>note(e.message));
}
document.addEventListener('click',async e=>{
 const t=e.target.closest&&e.target.closest('[data-hwc-personal-chat],[data-hwc-admin-personal-chat],[data-hwc-pc-admin-home],[data-hwc-pc-open],[data-hwc-pc-back]');
 if(!t)return;
 if(t.hasAttribute('data-hwc-personal-chat')){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();await openMemberInbox();return;}
 if(t.hasAttribute('data-hwc-pc-admin-home')){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();const v=$('hwcAdminPersonalChatView');if(v){v.hidden=true;v.style.display='none';}const home=$('adminSupportHome');if(home){home.hidden=false;home.style.display='block';}return;}
 if(t.hasAttribute('data-hwc-admin-personal-chat')){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();await openAdminInbox();return;}
 if(t.hasAttribute('data-hwc-pc-back')){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();backThread();return;}
 try{if(t.dataset.hwcPcMode==='admin')await openAdminChat(t.dataset.hwcPcOpen);else await openMemberChat(t.dataset.hwcPcOpen);}catch(err){note(err.message||'Conversation could not open.');}
},true);
document.addEventListener('click',async e=>{
 const b=e.target.closest&&e.target.closest('[data-hwc-pc-record]');if(!b)return;
 e.preventDefault();
 if(voiceRecorder&&voiceRecorder.state==='recording'){voiceRecorder.stop();b.textContent='🎙';return;}
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){note('Voice recording is not supported in this browser.');return;}
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:true});voiceChunks=[];voiceRecorder=new MediaRecorder(stream);
  voiceRecorder.ondataavailable=ev=>{if(ev.data&&ev.data.size)voiceChunks.push(ev.data);};
  voiceRecorder.onstop=()=>{const blob=new Blob(voiceChunks,{type:voiceRecorder.mimeType||'audio/webm'});const file=new File([blob],'voice-message.webm',{type:blob.type});const input=b.closest('form')?.querySelector('[data-hwc-pc-file]');if(input){const transfer=new DataTransfer();transfer.items.add(file);input.files=transfer.files;note('Voice recorded. Press send to deliver.');}stream.getTracks().forEach(track=>track.stop());voiceRecorder=null;};
  voiceRecorder.start();b.textContent='■';
 }catch(err){note(err.message||'Microphone permission is required.');}
},true);
document.addEventListener('submit',e=>{const f=e.target.closest&&e.target.closest('form[data-hwc-pc-send]');if(!f)return;e.preventDefault();send(f);},true);
document.addEventListener('input',e=>{
 if(e.target.id==='hwcPcSearch')loadMemberList().catch(x=>note(x.message));
 if(e.target.id==='hwcPcAdminSearch')loadAdminList().catch(x=>note(x.message));
});
window.openHwcPersonalChat=async function(type,leaderId){
 if(type==='leader'&&leaderId){try{await openLeaderChat(leaderId);}catch(e){note(e.message||'Leader conversation could not open.');}}
 else await openMemberInbox();
};
ensureViews();
refreshPersonalChatVisibility();
document.addEventListener('DOMContentLoaded',()=>{ensureViews();refreshPersonalChatVisibility();});
db.auth.onAuthStateChange(()=>{refreshPersonalChatVisibility();});
})();