/* HEWAD COIN — member guidance-only AI assistant.
   No write tools or account-changing actions are exposed to this website widget. */
(function(){
 'use strict';
 var db=window.hwcSupabase||(typeof hwcSupabase!=='undefined'?hwcSupabase:null);
 if(!db||!db.auth||!db.functions)return;
 var history=[],busy=false,visible=false,selectedImage=null;
 var css=' #hewad-ai-help{position:fixed;z-index:99990;right:16px;bottom:18px;font-family:Arial,sans-serif} #hewad-ai-help .ha-launch{border:1px solid #e0b94d;background:linear-gradient(135deg,#f6d77e,#a97919);color:#17120a;border-radius:30px;padding:12px 17px;font-weight:800;box-shadow:0 6px 22px #0008;cursor:pointer} #hewad-ai-help .ha-panel{display:none;position:absolute;right:0;bottom:60px;width:min(390px,calc(100vw - 28px));height:min(560px,72vh);background:#0d0e10;color:#f4f4f4;border:1px solid #8d6c2b;border-radius:18px;box-shadow:0 12px 45px #000b;overflow:hidden;flex-direction:column} #hewad-ai-help .ha-panel.open{display:flex} #hewad-ai-help .ha-head{display:flex;align-items:center;justify-content:space-between;padding:13px 15px;background:linear-gradient(120deg,#1b170e,#101114);border-bottom:1px solid #55431f} #hewad-ai-help .ha-head strong{color:#f3d27a;font-size:14px} #hewad-ai-help .ha-head small{display:block;color:#aaa;font-size:11px;margin-top:3px} #hewad-ai-help .ha-close{border:0;background:transparent;color:#ddd;font-size:23px;cursor:pointer} #hewad-ai-help .ha-log{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:10px} #hewad-ai-help .ha-msg{max-width:90%;white-space:pre-wrap;overflow-wrap:anywhere;padding:10px 12px;border-radius:13px;font-size:13px;line-height:1.5} #hewad-ai-help .ha-msg.bot{align-self:flex-start;background:#1a1b1e;border:1px solid #333} #hewad-ai-help .ha-msg.user{align-self:flex-end;background:#493914;color:#fff0c4;border:1px solid #765a25} #hewad-ai-help .ha-compose{display:flex;gap:7px;padding:10px;border-top:1px solid #333;background:#101113} #hewad-ai-help .ha-attach{border:1px solid #4b4b4b;background:#1a1b1e;color:#f3d27a;border-radius:10px;padding:0 11px;font-size:18px;cursor:pointer} #hewad-ai-help .ha-attach:disabled{opacity:.5} #hewad-ai-help textarea{flex:1;min-width:0;max-height:90px;resize:none;border:1px solid #4b4b4b;background:#08090a;color:#fff;border-radius:10px;padding:10px;font:13px Arial} #hewad-ai-help .ha-send{border:1px solid #b58b30;background:#d5ac4f;color:#1a1408;border-radius:10px;padding:0 13px;font-weight:800;cursor:pointer} #hewad-ai-help .ha-send:disabled{opacity:.55;cursor:wait} #hewad-ai-help .ha-note{padding:0 12px 8px;color:#888;font-size:10px;background:#101113} @media(max-width:520px){#hewad-ai-help{right:10px;bottom:12px}#hewad-ai-help .ha-panel{right:-2px;height:min(72vh,600px)}}';
 function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
 function addStyle(){if(document.getElementById('hewad-ai-help-css'))return;var s=document.createElement('style');s.id='hewad-ai-help-css';s.textContent=css;document.head.appendChild(s);}
 function addMessage(role,text){var log=document.getElementById('hewad-ai-log');if(!log)return;var n=el('div','ha-msg '+role,text);log.appendChild(n);log.scrollTop=log.scrollHeight;return n;}
 function openPanel(){visible=true;var p=document.querySelector('#hewad-ai-help .ha-panel');if(p)p.classList.add('open');var input=document.getElementById('hewad-ai-input');if(input)input.focus();}
 function closePanel(){visible=false;var p=document.querySelector('#hewad-ai-help .ha-panel');if(p)p.classList.remove('open');}
 function mount(){
  if(document.getElementById('hewad-ai-help'))return;
  addStyle();var host=el('div');host.id='hewad-ai-help';
  var launch=el('button','ha-launch','🤖 HEWAD AI');launch.type='button';launch.addEventListener('click',function(){visible?closePanel():openPanel();});
  var panel=el('div','ha-panel');
  var head=el('div','ha-head');var title=el('div');title.appendChild(el('strong','', 'HEWAD COIN AI ASSISTANT'));title.appendChild(el('small','','Website guidance · No actions executed'));
  var close=el('button','ha-close','×');close.type='button';close.setAttribute('aria-label','Close assistant');close.addEventListener('click',closePanel);head.append(title,close);
  var log=el('div','ha-log');log.id='hewad-ai-log';
  var compose=el('div','ha-compose');var attach=el('button','ha-attach','＋');attach.type='button';attach.title='Attach a screenshot or image';var imageInput=el('input');imageInput.type='file';imageInput.accept='image/jpeg,image/png,image/webp';imageInput.hidden=true;imageInput.addEventListener('change',function(){var file=imageInput.files&&imageInput.files[0];if(!file)return;if(file.size>5*1024*1024){addMessage('bot','انځور باید تر 5MB کم وي.');imageInput.value='';return;}selectedImage=file;attach.textContent='✓';attach.title=file.name;});attach.addEventListener('click',function(){imageInput.click();});var input=el('textarea');input.id='hewad-ai-input';input.rows=1;input.maxLength=4000;input.placeholder='Ask about your HEWAD COIN account…';
  var send=el('button','ha-send','Send');send.type='button';send.addEventListener('click',sendMessage);
  input.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage();}});
  compose.append(attach,imageInput,input,send);var note=el('div','ha-note','The assistant only explains and guides. You must complete all actions yourself on the website.');
  panel.append(head,log,compose,note);host.append(launch,panel);document.body.appendChild(host);
  addMessage('bot','السلام علیکم! زه د HEWAD COIN د وېب‌سایټ لارښود مرستیال یم. د حساب او وېب‌سایټ د کارولو پوښتنه وکړئ؛ هېڅ بدلون یا معامله نه اجرا کوم.');
 }
 async function sendMessage(){
  if(busy)return;var input=document.getElementById('hewad-ai-input'),send=document.querySelector('#hewad-ai-help .ha-send');
  var message=(input&&input.value||'').trim();if(!message&&!selectedImage)return;
  busy=true;if(send){send.disabled=true;send.textContent='…';}
  input.value='';addMessage('user',message);var pending=addMessage('bot','ځواب لیکل کېږي…');
  try{
   var imagePayload=null;if(selectedImage){imagePayload=await new Promise(function(resolve,reject){var reader=new FileReader();reader.onload=function(){var value=String(reader.result||'').split(',');if(value.length!==2)reject(new Error('Image could not be read'));else resolve({mime_type:selectedImage.type,data:value[1]});};reader.onerror=reject;reader.readAsDataURL(selectedImage);});}var result=await db.functions.invoke('hewad-ai-web',{body:{message:message||'Please analyze this image and help me understand it.',history:history.slice(-8),image:imagePayload}});
   if(result.error)throw result.error;
   var answer=result.data&&result.data.answer?String(result.data.answer):'ځواب ترلاسه نه شو؛ بیا هڅه وکړئ.';
   pending.textContent=answer;selectedImage=null;var attachButton=document.querySelector('#hewad-ai-help .ha-attach');if(attachButton){attachButton.textContent='＋';attachButton.title='Attach a screenshot or image';}var imagePicker=document.querySelector('#hewad-ai-help input[type=file]');if(imagePicker)imagePicker.value='';history.push({role:'user',content:message||'[Image attached]'},{role:'assistant',content:answer});history=history.slice(-12);
  }catch(e){pending.textContent='مرستیال اوس ځواب نه شي ورکولی. مهرباني وکړئ لږ وروسته بیا هڅه وکړئ.';console.warn('HEWAD web AI request failed',e);}
  finally{busy=false;if(send){send.disabled=false;send.textContent='Send';}if(input)input.focus();}
 }
 function sync(){db.auth.getSession().then(function(r){var user=r.data&&r.data.session&&r.data.session.user;if(user)mount();else{var host=document.getElementById('hewad-ai-help');if(host)host.remove();}}).catch(function(){});}
 sync();if(db.auth.onAuthStateChange)db.auth.onAuthStateChange(function(){sync();});
 console.info('HEWAD COIN guidance-only AI assistant initialized.');
})();