(function(){
'use strict';
const BUCKET='support-attachments';
const $=(root,sel)=>root.querySelector(sel);
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initials=name=>String(name||'H').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase()||'H';
const date=v=>v?new Date(v).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}):'';
const copy=async value=>{try{await navigator.clipboard.writeText(value);}catch(_){const t=document.createElement('textarea');t.value=value;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();}};
let memberView='menu',memberTicket=null,memberMessages=[],memberSettings=null,memberChannel=null,memberChannelTicketId=null,memberProfile=null,memberPendingFile=null,memberRecorder=null,memberLongPress=null;
let adminTicket=null,adminMessages=[],adminChannel=null,adminPendingFile=null,adminRecorder=null,adminLongPress=null;
let activeContext=null,rootForMember=null,rootForAdmin=null;
function styles(){
 if(document.getElementById('hwc-support-style'))return;
 const st=document.createElement('style');st.id='hwc-support-style';
 st.textContent=[
'#hwc-app .sport-page{width:100%;max-width:680px;margin:0 auto;padding-bottom:12px}',
'#hwc-app .sport-page-title{text-align:center;font-size:23px;font-weight:950;margin:8px 0 6px;color:var(--app-text)}',
'#hwc-app .sport-page-subtitle{text-align:center;color:var(--app-muted);font-size:12px;margin:0 0 20px}',
'#hwc-app .sport-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}',
'#hwc-app .sport-card{min-height:132px;border:1px solid var(--app-line);border-radius:17px;background:linear-gradient(145deg,var(--app-panel),var(--app-bg));color:var(--app-text);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:11px;padding:16px 10px;font:800 14px system-ui;box-shadow:0 8px 22px #0002;cursor:pointer}',
'#hwc-app .sport-card:active{transform:scale(.985)}',
'#hwc-app .sport-card-icon{width:48px;height:48px;border-radius:15px;display:grid;place-items:center;background:rgba(39,190,112,.13);color:#27c875}',
'#hwc-app .sport-card-icon svg{width:25px;height:25px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
'#hwc-app .sport-card small{font-size:10px;color:var(--app-muted);font-weight:650}',
'#hwc-app .sport-coming{color:#d6a83d}.sport-coming-label{font-size:10px;color:#d6a83d;font-weight:900}',
'#hwc-app .sport-chat-page{height:min(68dvh,680px);min-height:360px;display:flex;flex-direction:column;overflow:hidden;background:var(--app-bg);border-radius:14px;border:1px solid var(--app-line)}',
'#hwc-app[data-page="support"] .app-content{display:flex;flex-direction:column;min-height:0;overflow:hidden}',
'#hwc-app[data-page="support"] .sport-chat-page{flex:1;height:calc(100dvh - 190px);min-height:280px}',
'#hwc-app .sport-admin-statusbar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;background:var(--app-panel);border-bottom:1px solid var(--app-line);font-size:10px;color:var(--app-muted)}',
'#hwc-app .sport-chat-head{display:flex;align-items:center;gap:10px;min-height:58px;padding:8px 12px;background:var(--app-panel);border-bottom:1px solid var(--app-line);flex:0 0 auto}',
'#hwc-app .sport-back{width:34px;height:34px;border:0;border-radius:50%;background:transparent;color:var(--app-text);font-size:27px;line-height:1;cursor:pointer}',
'#hwc-app .sport-avatar{width:38px;height:38px;flex:0 0 38px;border-radius:50%;display:grid;place-items:center;overflow:hidden;background:#168b58;color:white;font-weight:900;font-size:12px}',
'#hwc-app .sport-avatar img{width:100%;height:100%;object-fit:cover}',
'#hwc-app .sport-chat-head-copy{min-width:0;flex:1}.sport-chat-head-copy strong{display:block;color:var(--app-text);font-size:14px}.sport-chat-head-copy small{display:block;color:var(--app-muted);font-size:10px;margin-top:2px}',
'#hwc-app .sport-chat-thread{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:14px 10px 18px;display:flex;flex-direction:column;gap:7px;background-color:var(--app-bg);background-image:radial-gradient(rgba(125,125,125,.09) .7px,transparent .7px);background-size:14px 14px}',
'#hwc-app .sport-chat-empty{margin:auto;max-width:270px;padding:18px;text-align:center;border-radius:14px;background:var(--app-panel);color:var(--app-muted);font-size:12px;line-height:1.6}',
'#hwc-app .sport-message-row{width:100%;display:flex;align-items:flex-end;gap:6px}.sport-message-row.member{justify-content:flex-end}.sport-message-row.admin{justify-content:flex-start}',
'#hwc-app .sport-bubble{position:relative;max-width:min(82%,440px);padding:8px 10px 6px;border-radius:12px;box-shadow:0 1px 2px #0002;overflow-wrap:anywhere;user-select:text}',
'#hwc-app .sport-message-row.member .sport-bubble{background:#d4f8d2;color:#15251a;border-bottom-right-radius:3px}.sport-message-row.admin .sport-bubble{background:#fff;color:#202020;border-bottom-left-radius:3px}',
'#hwc-app .sport-message-text{white-space:pre-wrap;font-size:13px;line-height:1.45}.sport-message-meta{display:flex;justify-content:flex-end;align-items:center;gap:5px;margin-top:4px;font-size:9px;color:#66736a}.sport-edited{font-style:italic}',
'#hwc-app .sport-attachment-image{display:block;max-width:100%;max-height:260px;border-radius:8px;margin:2px 0 5px;object-fit:contain}.sport-attachment-audio{display:block;width:min(260px,100%);height:38px;margin:4px 0}.sport-attachment-file{font-size:11px;color:inherit;text-decoration:underline}',
'#hwc-app .sport-chat-compose{flex:0 0 auto;padding:8px 9px calc(8px + env(safe-area-inset-bottom));background:var(--app-panel);border-top:1px solid var(--app-line)}',
'#hwc-app .sport-selected-file{font-size:10px;color:var(--app-muted);padding:0 6px 6px;min-height:0}.sport-compose-row{display:flex;align-items:flex-end;gap:6px}',
'#hwc-app .sport-compose-tools{display:flex;align-items:center;gap:4px}.sport-tool-btn{width:36px;height:38px;border:0;border-radius:50%;background:transparent;color:var(--app-text);display:grid;place-items:center;font-size:20px;cursor:pointer}.sport-tool-btn svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
'#hwc-app .sport-compose-input{flex:1;min-width:0;max-height:105px;min-height:40px;resize:none;border:1px solid var(--app-line);border-radius:21px;padding:10px 14px;background:var(--app-bg);color:var(--app-text);font:13px system-ui;outline:none}',
'#hwc-app .sport-send-btn{width:40px;height:40px;flex:0 0 40px;border:0;border-radius:50%;background:#169b5b;color:white;font-size:19px;font-weight:900;cursor:pointer}.sport-send-btn:disabled{opacity:.45}.sport-recording{background:#c83b43!important;color:#fff!important}',
'#hwc-app .sport-chat-note{font-size:9px;text-align:center;color:var(--app-muted);padding-top:5px}',
'#hwc-app .sport-context{position:fixed;z-index:100000;min-width:142px;padding:5px;background:var(--app-panel);border:1px solid var(--app-line);border-radius:11px;box-shadow:0 12px 35px #0007}.sport-context button{width:100%;display:block;text-align:left;border:0;background:transparent;color:var(--app-text);padding:9px 11px;border-radius:7px;font:650 12px system-ui}',
'#hwc-app .sport-admin-list{display:grid;gap:9px}.sport-admin-ticket{display:flex;align-items:center;gap:10px;width:100%;padding:12px;border:1px solid var(--app-line);border-radius:13px;background:var(--app-panel);color:var(--app-text);text-align:left;cursor:pointer}',
'#hwc-app .sport-admin-ticket-copy{flex:1;min-width:0}.sport-admin-ticket-copy strong{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sport-admin-ticket-copy small{display:block;color:var(--app-muted);font-size:10px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'#hwc-app .sport-admin-time{font-size:9px;color:var(--app-muted);white-space:nowrap}.sport-admin-count{font-size:10px;border-radius:20px;padding:3px 7px;background:rgba(35,190,110,.14);color:#27c875}',
'#hwc-app .sport-admin-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}.sport-admin-top h3{margin:0;color:var(--app-text);font-size:15px}.sport-admin-refresh{border:1px solid var(--app-line);border-radius:9px;background:var(--app-panel);color:var(--app-text);padding:8px 10px;font-size:11px}',
'#hwc-app .sport-admin-form{display:grid;gap:12px;max-width:520px}.sport-admin-form label{display:grid;gap:6px;color:var(--app-text);font-size:12px;font-weight:700}.sport-admin-form input,.sport-admin-form select{width:100%;min-height:43px;border:1px solid var(--app-line);border-radius:10px;background:var(--app-panel);color:var(--app-text);padding:9px 11px;font:13px system-ui}.sport-admin-save{border:0;border-radius:10px;background:#179b5d;color:white;padding:11px 15px;font-weight:800}',
'#hwc-app .sport-admin-info{padding:15px;border:1px solid var(--app-line);border-radius:12px;background:var(--app-panel);color:var(--app-muted);font-size:12px;line-height:1.6}',
'@media(max-width:370px){#hwc-app .sport-card{min-height:118px;padding:12px 6px;font-size:12px}#hwc-app .sport-chat-thread{padding-inline:7px}}'
 ].join('');
 document.head.appendChild(st);
}
async function getSettings(client,force){if(memberSettings&&!force)return memberSettings;const r=await client.from('support_settings').select('support_email,telegram_contact_type,telegram_contact_value').eq('id',true).maybeSingle();if(r.error)throw r.error;memberSettings=r.data||{};return memberSettings;}
function avatarHtml(url,name){return url?'<span class="sport-avatar"><img src="'+esc(url)+'" alt=""></span>':'<span class="sport-avatar">'+esc(initials(name))+'</span>';}
function menuMarkup(s){
 const tg=!!String(s.telegram_contact_value||'').trim(),em=!!String(s.support_email||'').trim();
 return '<section class="app-page sport-page"><h1 class="sport-page-title">Sport</h1><p class="sport-page-subtitle">Choose how you want to contact HEWAD COIN Support.</p><div class="sport-grid">'+
 '<button class="sport-card" type="button" data-sport-action="telegram"><span class="sport-card-icon"><svg viewBox="0 0 24 24"><path d="m21 3-7.1 18-3.8-7.1L3 10.1 21 3Z"/><path d="m10.1 13.9 5-5"/></svg></span>Telegram Sport<small>'+(tg?'Open Telegram Support':'Contact not configured')+'</small></button>'+
 '<button class="sport-card" type="button" data-sport-action="website"><span class="sport-card-icon"><svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9a2.5 2.5 0 0 1-2.5 2.5H10l-5 4v-4.3A2.5 2.5 0 0 1 4 14.5Z"/><path d="M8 8h8M8 12h5"/></svg></span>Website Sport<small>Chat with our support team</small></button>'+
 '<button class="sport-card" type="button" data-sport-action="email"><span class="sport-card-icon"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg></span>Email Sport<small>'+(em?'Open email':'Contact not configured')+'</small></button>'+
 '<button class="sport-card sport-coming" type="button" data-sport-action="ai"><span class="sport-card-icon"><svg viewBox="0 0 24 24"><path d="M12 3v3M12 18v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1"/><circle cx="12" cy="12" r="5"/></svg></span>AI Sport<span class="sport-coming-label">Coming Soon</span><small>AI-powered support</small></button></div></section>';
}
function chatMarkup(name,status,backLabel,avatar){return '<section class="app-page sport-page sport-chat-page"><header class="sport-chat-head"><button class="sport-back" type="button" data-chat-back aria-label="'+esc(backLabel||'Back')+'">‹</button>'+avatarHtml(avatar||'',name)+'<div class="sport-chat-head-copy"><strong>'+esc(name)+'</strong><small>'+esc(status||'HEWAD COIN Support')+'</small></div></header><div class="sport-chat-thread" data-chat-thread><div class="sport-chat-empty">Loading conversation…</div></div><form class="sport-chat-compose" data-chat-form><div class="sport-selected-file" data-selected-file></div><div class="sport-compose-row"><div class="sport-compose-tools"><button class="sport-tool-btn" type="button" data-chat-attach aria-label="Attach image" title="Attach image"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button><input type="file" accept="image/jpeg,image/png,image/webp" hidden data-chat-file></div><textarea class="sport-compose-input" rows="1" maxlength="4000" placeholder="Message" aria-label="Message" data-chat-input></textarea><button class="sport-tool-btn" type="button" data-chat-mic aria-label="Hold to record voice message" title="Hold to record"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8"/></svg></button><button class="sport-send-btn" type="submit" aria-label="Send message" data-chat-send>➤</button></div><div class="sport-chat-note" data-chat-note>Hold the microphone to record a voice message.</div></form></section>';}
async function signedAttachment(client,m){if(!m.attachment_path)return null;const r=await client.storage.from(BUCKET).createSignedUrl(m.attachment_path,3600);return r.error?null:r.data&&r.data.signedUrl||null;}
async function messageMarkup(client,m,userId){
 const own=m.sender_id===userId,role=m.sender_role==='admin'?'admin':'member';let media='';const url=await signedAttachment(client,m);
 if(url&&String(m.attachment_mime_type||'').startsWith('image/'))media='<img class="sport-attachment-image" src="'+esc(url)+'" alt="'+esc(m.attachment_name||'Support image')+'" loading="lazy">';
 else if(url&&String(m.attachment_mime_type||'').startsWith('audio/'))media='<audio class="sport-attachment-audio" controls preload="metadata" src="'+esc(url)+'"></audio>';
 else if(m.attachment_name)media='<span class="sport-attachment-file">'+esc(m.attachment_name)+'</span>';
 const text=String(m.message||'');
 return '<div class="sport-message-row '+role+'" data-message-row="'+esc(m.id)+'"><div class="sport-bubble" data-message-id="'+esc(m.id)+'" data-message-own="'+(own?'1':'0')+'" data-message-text="'+esc(text)+'">'+media+(text?'<div class="sport-message-text">'+esc(text)+'</div>':'')+'<div class="sport-message-meta">'+(m.edited_at?'<span class="sport-edited">edited</span>':'')+'<span>'+esc(date(m.created_at))+'</span>'+(own&&m.read_at?' <span aria-label="Read">✓✓</span>':'')+'</div></div></div>';
}
async function renderMessages(root,client,messages,user){
 const thread=$(root,'[data-chat-thread]');if(!thread)return;
 const html=await Promise.all(messages.map(m=>messageMarkup(client,m,user.id)));
 thread.innerHTML=html.join('')||'<div class="sport-chat-empty">This is the beginning of your support conversation. Send us a message and our team will reply here.</div>';
 thread.scrollTop=thread.scrollHeight;bindMessageActions(thread,client,user);
}
function closeContext(){if(activeContext){activeContext.remove();activeContext=null;}}
function showContext(target,client,user){
 closeContext();const id=target.dataset.messageId,own=target.dataset.messageOwn==='1',text=target.dataset.messageText||'';
 const menu=document.createElement('div');menu.className='sport-context';menu.innerHTML='<button type="button" data-context="copy">Copy</button>'+(own?'<button type="button" data-context="edit">Edit</button><button type="button" data-context="delete">Delete</button>':'');
 const rect=target.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(window.innerWidth-155,rect.left))+'px';menu.style.top=Math.max(8,Math.min(window.innerHeight-130,rect.bottom))+'px';document.body.appendChild(menu);activeContext=menu;
 menu.addEventListener('click',async e=>{
  const action=e.target.closest('[data-context]')?.dataset.context;if(!action)return;closeContext();
  if(action==='copy'){await copy(text);return;}
  if(action==='edit'){if(!text)return;const next=prompt('Edit message',text);if(next===null||!next.trim())return;const r=await client.from('support_messages').update({message:next.trim(),edited_at:new Date().toISOString()}).eq('id',id);if(r.error)alert(r.error.message||'Unable to edit message.');else if(adminTicket)loadAdminChat(rootForAdmin,client,adminTicket,user);else loadMemberChat(rootForMember,client,user);return;}
  if(action==='delete'){if(!confirm('Delete this message?'))return;const found=(adminTicket?adminMessages:memberMessages).find(x=>x.id===id);const r=await client.from('support_messages').delete().eq('id',id);if(r.error){alert(r.error.message||'Unable to delete message.');return;}if(found&&found.attachment_path)await client.storage.from(BUCKET).remove([found.attachment_path]);if(adminTicket)loadAdminChat(rootForAdmin,client,adminTicket,user);else loadMemberChat(rootForMember,client,user);}
 });
 setTimeout(()=>document.addEventListener('pointerdown',outsideContext,{once:true}),0);
}
function outsideContext(e){if(activeContext&&!activeContext.contains(e.target))closeContext();}
function bindMessageActions(thread,client,user){
 thread.querySelectorAll('[data-message-id]').forEach(b=>{
  b.addEventListener('contextmenu',e=>{e.preventDefault();showContext(b,client,user);});
  b.addEventListener('pointerdown',()=>{const t=setTimeout(()=>showContext(b,client,user),550);if(adminTicket)adminLongPress=t;else memberLongPress=t;});
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>clearTimeout(adminTicket?adminLongPress:memberLongPress)));
 });
}
async function loadMemberChat(root,client,user){
 if(!memberTicket)return;
 const r=await client.from('support_messages').select('id,ticket_id,sender_id,sender_role,message,created_at,edited_at,deleted_at,read_at,attachment_path,attachment_mime_type,attachment_name,attachment_size_bytes').eq('ticket_id',memberTicket.id).is('deleted_at',null).order('created_at',{ascending:true}).limit(300);
 if(r.error){const t=$(root,'[data-chat-thread]');if(t)t.innerHTML='<div class="sport-chat-empty">'+esc(r.error.message)+'</div>';return;}
 memberMessages=r.data||[];const unread=memberMessages.filter(m=>m.sender_role==='admin'&&!m.read_at).map(m=>m.id);if(unread.length)await client.from('support_messages').update({read_at:new Date().toISOString()}).in('id',unread);await renderMessages(root,client,memberMessages,user);
}
async function ensureMemberTicket(client,user){
 if(memberTicket&&memberTicket.status!=='closed')return memberTicket;
 if(memberTicket&&memberTicket.status==='closed')stopMemberRealtime();
 const r=await client.from('support_tickets').select('id,subject,status,updated_at').eq('user_id',user.id).neq('status','closed').order('updated_at',{ascending:false}).limit(1).maybeSingle();
 if(r.error)throw r.error;memberTicket=r.data||null;return memberTicket;
}
async function uploadAttachment(client,ticketId,user,file){
 if(!file)return null;const isImage=String(file.type||'').startsWith('image/'),isAudio=String(file.type||'').startsWith('audio/');
 if(!isImage&&!isAudio)throw new Error('Only images and voice messages are supported.');
 if(isImage&&file.size>5*1024*1024)throw new Error('Image must be 5 MB or smaller.');
 if(isAudio&&file.size>15*1024*1024)throw new Error('Voice message must be 15 MB or smaller.');
 const safe=(file.name||('voice-'+Date.now()+'.webm')).replace(/[^a-zA-Z0-9._-]/g,'_').slice(-90),path=ticketId+'/'+user.id+'/'+Date.now()+'-'+safe;
 const mime=String(file.type||'application/octet-stream').split(';')[0];const up=await client.storage.from(BUCKET).upload(path,file,{contentType:mime,upsert:false});if(up.error)throw up.error;
 return {attachment_path:path,attachment_mime_type:mime,attachment_name:file.name||safe,attachment_size_bytes:file.size};
}
async function sendMemberMessage(root,client,user){
 const input=$(root,'[data-chat-input]'),send=$(root,'[data-chat-send]'),text=String(input?.value||'').trim(),file=memberPendingFile;if(!text&&!file)return;send.disabled=true;
 try{let ticket=await ensureMemberTicket(client,user);if(!ticket){const t=await client.from('support_tickets').insert({user_id:user.id,subject:'Website Support',message:text||'Attachment sent',category:'General'}).select('id,subject,status,updated_at').single();if(t.error)throw t.error;memberTicket=t.data;ticket=memberTicket;}
  const attachment=await uploadAttachment(client,ticket.id,user,file),ins=await client.from('support_messages').insert({ticket_id:ticket.id,sender_id:user.id,sender_role:'member',message:text,...(attachment||{})});if(ins.error)throw ins.error;
  memberPendingFile=null;input.value='';$(root,'[data-selected-file]').textContent='';const fileInput=$(root,'[data-chat-file]');if(fileInput)fileInput.value='';await loadMemberChat(root,client,user);subscribeMemberRealtime(root,client,user);
 }catch(err){alert(err.message||'Message could not be sent.');}finally{send.disabled=false;}
}
function stopMemberRealtime(){if(memberChannel){memberChannel.unsubscribe();memberChannel=null;}memberChannelTicketId=null;}
function subscribeMemberRealtime(root,client,user){if(!memberTicket)return;if(memberChannel&&memberChannelTicketId===memberTicket.id)return;stopMemberRealtime();const id=memberTicket.id;memberChannelTicketId=id;memberChannel=client.channel('hwc-sport-member-'+id).on('postgres_changes',{event:'*',schema:'public',table:'support_messages',filter:'ticket_id=eq.'+id},()=>{if(memberView==='chat'&&memberTicket&&memberTicket.id===id)loadMemberChat(root,client,user);}).on('postgres_changes',{event:'UPDATE',schema:'public',table:'support_tickets',filter:'id=eq.'+id},payload=>{if(memberTicket&&memberTicket.id===id&&payload.new)memberTicket=payload.new;}).subscribe();}
async function startRecording(button,client,user,root,adminMode){
 const note=$(root,'[data-chat-note]');if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){alert('Voice recording is not supported in this browser.');return;}
 try{const stream=await navigator.mediaDevices.getUserMedia({audio:true}),types=['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus','audio/mp4'],mime=types.find(t=>MediaRecorder.isTypeSupported(t)),recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined),chunks=[];
  recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
  recorder.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());button.classList.remove('sport-recording');button.textContent='🎙';if(note)note.textContent='Hold the microphone to record a voice message.';
   const type=recorder.mimeType||'audio/webm',blob=new Blob(chunks,{type}),file=new File([blob],'voice-'+Date.now()+'.'+(type.includes('ogg')?'ogg':type.includes('mp4')?'m4a':'webm'),{type});
   if(adminMode){adminPendingFile=file;$(root,'[data-selected-file]').textContent='Voice message ready · '+Math.ceil(file.size/1024)+' KB';await sendAdminMessage(root,client,user);}
   else{memberPendingFile=file;$(root,'[data-selected-file]').textContent='Voice message ready · '+Math.ceil(file.size/1024)+' KB';await sendMemberMessage(root,client,user);}
  };
  if(adminMode)adminRecorder=recorder;else memberRecorder=recorder;recorder.start();button.classList.add('sport-recording');button.textContent='●';if(note)note.textContent='Recording… release to send.';if(button.dataset.holdReleased==='1')recorder.stop();
 }catch(err){alert(err.message||'Microphone permission is required.');}
}
function stopRecording(adminMode){const r=adminMode?adminRecorder:memberRecorder;if(r&&r.state==='recording')r.stop();}
function wireComposer(root,client,user,adminMode){
 const form=$(root,'[data-chat-form]'),input=$(root,'[data-chat-input]'),attach=$(root,'[data-chat-attach]'),fileInput=$(root,'[data-chat-file]'),mic=$(root,'[data-chat-mic]');
 if(attach&&fileInput)attach.addEventListener('click',()=>fileInput.click());
 if(fileInput)fileInput.addEventListener('change',()=>{const f=fileInput.files&&fileInput.files[0];if(!f)return;if(f.size>5*1024*1024){alert('Image must be 5 MB or smaller.');fileInput.value='';return;}if(adminMode)adminPendingFile=f;else memberPendingFile=f;$(root,'[data-selected-file]').textContent=f.name+' · '+Math.ceil(f.size/1024)+' KB';});
 if(form)form.addEventListener('submit',e=>{e.preventDefault();if(adminMode)sendAdminMessage(root,client,user);else sendMemberMessage(root,client,user);});
 if(input)input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();form.requestSubmit();}});
 if(mic){mic.addEventListener('pointerdown',e=>{e.preventDefault();mic.dataset.holdReleased='0';startRecording(mic,client,user,root,adminMode);});['pointerup','pointercancel','pointerleave'].forEach(ev=>mic.addEventListener(ev,()=>{mic.dataset.holdReleased='1';stopRecording(adminMode);}));}
}
async function loadMemberChatView(root,client,user){
 stopMemberRealtime();
 const p=await client.from('profiles').select('first_name,last_name,avatar_url').eq('id',user.id).maybeSingle();memberProfile=p.data||{};
 root.innerHTML=chatMarkup('HEWAD COIN Support','Usually replies as soon as possible','Back');
 $(root,'[data-chat-back]').addEventListener('click',()=>{if(history.state&&history.state.sportChat){history.back();return;}memberView='menu';stopMemberRealtime();renderMember(root,client,user);});
 wireComposer(root,client,user,false);const latest=await client.from('support_tickets').select('id,subject,status,updated_at').eq('user_id',user.id).order('updated_at',{ascending:false}).limit(1).maybeSingle();if(latest.error)throw latest.error;memberTicket=latest.data||null;
 if(memberTicket){await loadMemberChat(root,client,user);subscribeMemberRealtime(root,client,user);}
 else $(root,'[data-chat-thread]').innerHTML='<div class="sport-chat-empty">Welcome to HEWAD COIN Support. Send us a message and our team will reply here.</div>';
}
async function renderMember(root,client,user){
 styles();if(memberView==='chat'){await loadMemberChatView(root,client,user);return;}root.innerHTML=menuMarkup(memberSettings||{});
 root.querySelectorAll('[data-sport-action]').forEach(btn=>btn.addEventListener('click',async()=>{
  const action=btn.dataset.sportAction;if(action==='ai'){alert('AI Sport is coming soon.');return;}if(action==='website'){memberView='chat';history.pushState({hwcApp:true,appPage:'support',sportChat:true},'','#app-support-chat');await renderMember(root,client,user);return;}
  try{const s=await getSettings(client,true);if(action==='email'){const email=String(s.support_email||'').trim();if(!email){alert('Email Support has not been configured yet.');return;}window.location.href='mailto:'+email;return;}
   if(action==='telegram'){const value=String(s.telegram_contact_value||'').trim();if(!value){alert('Telegram Support has not been configured yet.');return;}const url=s.telegram_contact_type==='phone'?'https://t.me/+'+value.replace(/[^\d]/g,''):'https://t.me/'+value.replace(/^@/,'');window.open(url,'_blank','noopener,noreferrer');}
  }catch(err){alert(err.message||'Support contact settings could not be loaded.');}
 }));
}
window.hwcSupportRenderMember=async function({content}){styles();adminTicket=null;stopAdminRealtime();const client=window.hwcSupabase,user=window.hwcCurrentUser;if(!client||!user){content.innerHTML='<section class="app-page"><div class="app-empty">Please sign in again to use Sport.</div></section>';return;}rootForMember=content;try{await getSettings(client,false);}catch(_){memberSettings={};}await renderMember(content,client,user);};
async function sendAdminMessage(root,client,user){
 const input=$(root,'[data-chat-input]'),send=$(root,'[data-chat-send]'),text=String(input?.value||'').trim(),file=adminPendingFile;if(!text&&!file)return;send.disabled=true;
 try{const attachment=await uploadAttachment(client,adminTicket.id,user,file),ins=await client.from('support_messages').insert({ticket_id:adminTicket.id,sender_id:user.id,sender_role:'admin',message:text,...(attachment||{})});if(ins.error)throw ins.error;
  const stamp=new Date().toISOString(),up=await client.from('support_tickets').update({status:'in_progress',replied_by:user.id,replied_at:stamp,updated_at:stamp}).eq('id',adminTicket.id);if(up.error)throw up.error;
  adminPendingFile=null;input.value='';$(root,'[data-selected-file]').textContent='';const fi=$(root,'[data-chat-file]');if(fi)fi.value='';await loadAdminChat(root,client,adminTicket,user);
 }catch(err){alert(err.message||'Reply could not be sent.');}finally{send.disabled=false;}
}
function stopAdminRealtime(){if(adminChannel){adminChannel.unsubscribe();adminChannel=null;}}
async function loadAdminChat(root,client,ticket,user){
 const r=await client.from('support_messages').select('id,ticket_id,sender_id,sender_role,message,created_at,edited_at,deleted_at,read_at,attachment_path,attachment_mime_type,attachment_name,attachment_size_bytes').eq('ticket_id',ticket.id).is('deleted_at',null).order('created_at',{ascending:true}).limit(500);
 if(r.error){const t=$(root,'[data-chat-thread]');if(t)t.innerHTML='<div class="sport-chat-empty">'+esc(r.error.message)+'</div>';return;}
 adminMessages=r.data||[];const unread=adminMessages.filter(m=>m.sender_role==='member'&&!m.read_at).map(m=>m.id);if(unread.length)await client.from('support_messages').update({read_at:new Date().toISOString()}).in('id',unread);await renderMessages(root,client,adminMessages,user);
}
async function adminChat(root,client,user,ticket,member,pushHistory=true){
 if(pushHistory)history.pushState({hwcApp:true,appPage:'admin-control',adminModule:'support',adminOption:'Website Support',sportAdminChat:true},'','#app-admin-control-support-chat-'+ticket.id);
 adminTicket=ticket;stopAdminRealtime();rootForAdmin=root;const name=[member.first_name,member.last_name].filter(Boolean).join(' ')||ticket.user_email||'Member';
 root.innerHTML=chatMarkup(name,ticket.user_email||'Member Support','Back',member.avatar_url||'');
 const statusBar=document.createElement('div');statusBar.className='sport-admin-statusbar';statusBar.innerHTML='<span>Status: '+esc(ticket.status)+'</span><span><button class="sport-admin-refresh" data-ticket-status="resolved">Resolve</button> <button class="sport-admin-refresh" data-ticket-status="closed">Close</button></span>';
 $(root,'[data-chat-thread]').before(statusBar);
 $(root,'[data-chat-back]').addEventListener('click',()=>{if(history.state&&history.state.sportAdminChat){history.back();return;}stopAdminRealtime();adminTicket=null;window.hwcSupportAdminLoadOption({root,option:'Website Support',client,user});});
 root.querySelectorAll('[data-ticket-status]').forEach(b=>b.addEventListener('click',async()=>{const up=await client.from('support_tickets').update({status:b.dataset.ticketStatus,updated_at:new Date().toISOString()}).eq('id',ticket.id);if(up.error){alert(up.error.message);return;}ticket.status=b.dataset.ticketStatus;await adminChat(root,client,user,ticket,member,false);}));
 wireComposer(root,client,user,true);await loadAdminChat(root,client,ticket,user);
 adminChannel=client.channel('hwc-sport-admin-'+ticket.id).on('postgres_changes',{event:'*',schema:'public',table:'support_messages',filter:'ticket_id=eq.'+ticket.id},()=>loadAdminChat(root,client,ticket,user)).subscribe();
}
async function loadAdminList(root,client,user){
 stopAdminRealtime();adminTicket=null;const q=await client.from('support_tickets').select('id,user_id,subject,status,user_email,created_at,updated_at,category').order('updated_at',{ascending:false}).limit(200);if(q.error)throw q.error;
 const tickets=q.data||[],ids=[...new Set(tickets.map(t=>t.user_id).filter(Boolean))];let profiles=[];
 if(ids.length){const p=await client.from('profiles').select('id,first_name,last_name,avatar_url').in('id',ids);if(!p.error)profiles=p.data||[];}
 const pm={};profiles.forEach(p=>pm[p.id]=p);const tids=tickets.map(t=>t.id);let messages=[];
 if(tids.length){const m=await client.from('support_messages').select('id,ticket_id,sender_role,message,created_at,read_at,attachment_name').in('ticket_id',tids).order('created_at',{ascending:false}).limit(500);if(!m.error)messages=m.data||[];}
 const latest={};messages.forEach(m=>{if(!latest[m.ticket_id])latest[m.ticket_id]=m;});
 root.innerHTML='<div class="sport-admin-top"><h3>Website Support</h3><button class="sport-admin-refresh" data-admin-refresh>Refresh</button></div><div class="sport-admin-list">'+(tickets.length?tickets.map(t=>{
  const p=pm[t.user_id]||{},name=[p.first_name,p.last_name].filter(Boolean).join(' ')||t.user_email||'Member',last=latest[t.id],unread=messages.filter(m=>m.ticket_id===t.id&&m.sender_role==='member'&&!m.read_at).length,preview=last?(last.message|| (last.attachment_name?'Attachment':'New message')):(t.subject||'Website Support');
  return '<button class="sport-admin-ticket" type="button" data-admin-ticket="'+esc(t.id)+'">'+avatarHtml(p.avatar_url,name)+'<span class="sport-admin-ticket-copy"><strong>'+esc(name)+'</strong><small>'+esc(preview)+'</small><small>'+esc(t.user_email||'')+' · '+esc(t.status)+'</small></span>'+(unread?'<span class="sport-admin-count">'+unread+'</span>':'')+'<span class="sport-admin-time">'+esc(date(t.updated_at))+'</span></button>';
 }).join(''):'<div class="sport-admin-info">No Website Support conversations yet.</div>')+'</div>';
 root.querySelectorAll('[data-admin-ticket]').forEach(b=>b.addEventListener('click',async()=>{const ticket=tickets.find(t=>t.id===b.dataset.adminTicket);if(ticket)await adminChat(root,client,user,ticket,pm[ticket.user_id]||{});}));
}
async function settingsForm(root,client,user,kind){
 const r=await client.from('support_settings').select('support_email,telegram_contact_type,telegram_contact_value').eq('id',true).maybeSingle();if(r.error)throw r.error;const s=r.data||{};
 if(kind==='telegram')root.innerHTML='<div class="sport-admin-top"><h3>Telegram Support</h3></div><form class="sport-admin-form" data-support-setting-form><label>Telegram Contact Type<select name="type"><option value="username" '+(s.telegram_contact_type!=='phone'?'selected':'')+'>Telegram Username</option><option value="phone" '+(s.telegram_contact_type==='phone'?'selected':'')+'>Telegram Number</option></select></label><label>Telegram Username or Number<input name="value" value="'+esc(s.telegram_contact_value||'')+'" placeholder="@username or +country code number" required></label><button class="sport-admin-save" type="submit">Save Telegram Support</button></form>';
 else root.innerHTML='<div class="sport-admin-top"><h3>Email Support</h3></div><form class="sport-admin-form" data-support-setting-form><label>Support Email Address<input name="email" type="email" value="'+esc(s.support_email||'')+'" placeholder="support@example.com" required></label><button class="sport-admin-save" type="submit">Save Email Support</button></form>';
 $(root,'[data-support-setting-form]').addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget;let payload={updated_by:user.id,updated_at:new Date().toISOString()};
  if(kind==='telegram'){payload.telegram_contact_type=f.elements.type.value;payload.telegram_contact_value=f.elements.value.value.trim();if(!payload.telegram_contact_value)return alert('Enter a Telegram username or number.');}
  else{payload.support_email=f.elements.email.value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.support_email))return alert('Enter a valid email address.');}
  const up=await client.from('support_settings').update(payload).eq('id',true);if(up.error){alert(up.error.message||'Settings could not be saved.');return;}memberSettings=null;alert('Support settings saved.');
 });
}
window.hwcSupportLeavePage=function(){if(memberView==='chat'){memberView='menu';stopMemberRealtime();}};
window.hwcSupportHandlePopstate=function(){if(memberView!=='chat')return false;const content=document.querySelector('#hwc-app[data-page="support"] #app-content');if(!content)return false;memberView='menu';stopMemberRealtime();renderMember(content,window.hwcSupabase,window.hwcCurrentUser);return true;};
window.hwcSupportAdminLoadOption=async function({root,option,client,user}){
 styles();if(!root||!client||!user)return;
 if(option!=='Website Support'){stopAdminRealtime();adminTicket=null;}
 try{if(option==='Website Support'){await loadAdminList(root,client,user);return;}if(option==='Telegram Support'){await settingsForm(root,client,user,'telegram');return;}if(option==='Email Support'){await settingsForm(root,client,user,'email');return;}if(option==='AI Support'){root.innerHTML='<div class="sport-admin-top"><h3>AI Support</h3></div><div class="sport-admin-info">AI Support is coming soon. It is not active yet.</div>';return;}root.innerHTML='<div class="sport-admin-info">Select a Sport Management option.</div>';}
 catch(err){root.innerHTML='<div class="sport-admin-info">'+esc(err.message||'Unable to load Support Management.')+'</div>';}
};
})();