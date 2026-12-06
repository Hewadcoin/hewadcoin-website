/* HEWAD COIN — Premium Support System */
(function () {
  'use strict';
  if (window.__HEWAD_SUPPORT_SYSTEM__) return;
  window.__HEWAD_SUPPORT_SYSTEM__ = true;

  const db = (typeof hwcSupabase !== 'undefined') ? hwcSupabase : window.hwcSupabase;
  if (!db) return;

  const $ = (id) => document.getElementById(id);
  const currentUser = async () => {
    let user = (typeof hwcCurrentUser !== 'undefined') ? hwcCurrentUser : null;
    if (!user) {
      const result = await db.auth.getUser();
      user = result.data && result.data.user;
    }
    return user || null;
  };
  const notice = (message) => {
    if (typeof showNotice === 'function') showNotice(message);
    else console.info('[HEWAD Support]', message);
  };
  const lang = () => {
    try { return document.documentElement.lang || localStorage.getItem('hewad-coin-language') || 'en'; }
    catch (_) { return document.documentElement.lang || 'en'; }
  };
  const words = {
    en: {
      support:'SUPPORT', supportDesc:'Choose one of the four official ways to contact HEWAD COIN support.', telegram:'Telegram Support', email:'Email Support', ai:'AI Support', website:'Website Support',
      telegramDesc:'Contact the official HEWAD COIN Telegram support.', emailDesc:'Send a message to our official support email.',
      aiDesc:'Get quick answers from the HEWAD COIN AI assistant.', websiteDesc:'Chat directly with the HEWAD COIN support team.',
      back:'Back to Support', history:'Chat History', newChat:'＋ New Conversation', send:'Send', message:'Write your message…',
      noChats:'No conversations yet.', noMessages:'Start the conversation by sending a message.',
      noEmail:'Support email has not been configured yet.', noTelegram:'Telegram support has not been configured yet.',
      new:'New', read:'Read', sentStatus:'Sent', humanSupport:'Contact Human Support', replied:'Replied', closed:'Closed', closedNotice:'This conversation is closed. Start a new conversation to contact support.', copy:'Copy', delete:'Delete', close:'Close',
      websiteTitle:'Website Support', telegramTitle:'Telegram Support', supportEmail:'Official Support Email',
      saveEmail:'Save Support Email', contactType:'Telegram contact type', username:'Telegram Username',
      phone:'Telegram Mobile Number', saveTelegram:'Save Telegram Contact', search:'Search conversations…',
      all:'All statuses', open:'New', in_progress:'Read', resolved:'Replied',
      reply:'Write your reply…', attach:'Attach image', imageOnly:'Image attachment', sending:'Sending…',
      confirmDelete:'Delete this conversation permanently?', confirmMessage:'Delete this message?',
      noTickets:'No support conversations yet.', selectTicket:'Select a conversation to read and reply.',
      noAdminTickets:'No support requests found.', emailSaved:'Support email saved.', telegramSaved:'Telegram contact saved.',
      sent:'Message sent.', uploadError:'Only JPG, PNG, or WEBP images up to 5 MB are allowed.',
      signIn:'Please sign in to use Support.', failed:'Something went wrong. Please try again.',
      aiUnavailable:'AI Support is temporarily unavailable. Please try again later.',
      conversation:'Conversation', user:'You', admin:'HEWAD COIN Support', assistant:'HEWAD COIN AI',
      startNew:'Start a new conversation', chooseImage:'Choose image', adminInbox:'Support Inbox',
      userEmail:'Email', accountId:'Account ID', status:'Status', date:'Last activity',
      deleteConversation:'Delete conversation', markClosed:'Close conversation', reopen:'Reopen conversation',
      emailPlaceholder:'support@example.com', usernamePlaceholder:'@hewadcoin_support', phonePlaceholder:'+93…',
      telegramUser:'Username', telegramPhone:'Mobile number', noAccess:'You do not have permission to manage support.', voiceRecord:"Record voice", stopRecording:"Stop recording", recording:"Recording", attachMedia:"Attach photo / audio", voiceMessage:"Voice message", removeAttachment:"Remove attachment", mediaHint:"Photo up to 5 MB · Voice up to 15 MB", mediaError:"Use JPG, PNG or WEBP up to 5 MB, or audio up to 15 MB.", micError:"Microphone access is unavailable. Allow microphone access and use the secure website.", audioUnsupported:"Voice recording is not supported by this browser.", unread:'unread'
    },
    ps: {
      support:'د ملاتړ مرکز', supportDesc:'د HEWAD COIN له ملاتړ سره د اړیکې لپاره له څلورو لارو یوه وټاکئ.', telegram:'ټیلیګرام ملاتړ', email:'د ایمیل ملاتړ', ai:'د AI ملاتړ', website:'د وېب‌سایټ ملاتړ',
      telegramDesc:'د HEWAD COIN له رسمي ټیلیګرام ملاتړ سره اړیکه ونیسئ.', emailDesc:'زموږ رسمي ملاتړ ایمیل ته پیغام واستوئ.',
      aiDesc:'د HEWAD COIN له AI مرستیال څخه چټک ځوابونه ترلاسه کړئ.', websiteDesc:'د HEWAD COIN له ملاتړ ډلې سره مستقیم چټ وکړئ.',
      back:'ملاتړ ته بېرته', history:'د خبرو تاریخچه', newChat:'＋ نوې مکالمه', send:'لېږل', message:'خپل پیغام ولیکئ…',
      noChats:'تر اوسه مکالمې نشته.', noMessages:'د پیغام په لېږلو خبرې پیل کړئ.',
      noEmail:'د ملاتړ ایمیل لا نه دی ثبت شوی.', noTelegram:'د ټیلیګرام ملاتړ معلومات لا نه دي ثبت شوي.',
      new:'نوی', read:'لوستل شوی', sentStatus:'لېږل شوی', humanSupport:'له انساني ملاتړ سره اړیکه', replied:'ځواب ورکړل شوی', closed:'بند', closedNotice:'دا مکالمه بنده ده. د ملاتړ لپاره نوې مکالمه پیل کړئ.', copy:'کاپي', delete:'حذف', close:'بندول',
      websiteTitle:'د وېب‌سایټ ملاتړ', telegramTitle:'د ټیلیګرام ملاتړ', supportEmail:'رسمي ملاتړ ایمیل',
      saveEmail:'د ملاتړ ایمیل خوندي کول', contactType:'د ټیلیګرام اړیکې ډول', username:'ټیلیګرام یوزرنیم',
      phone:'د ټیلیګرام موبایل شمېره', saveTelegram:'د ټیلیګرام اړیکه خوندي کول', search:'مکالمې ولټوئ…',
      all:'ټول حالتونه', open:'نوی', in_progress:'لوستل شوی', resolved:'ځواب ورکړل شوی',
      reply:'خپل ځواب ولیکئ…', attach:'انځور نښلول', imageOnly:'د انځور ضمیمه', sending:'لېږل کېږي…',
      confirmDelete:'دا مکالمه د تل لپاره حذف کړئ؟', confirmMessage:'دا پیغام حذف کړئ؟',
      noTickets:'تر اوسه د ملاتړ مکالمې نشته.', selectTicket:'د لوستلو او ځواب لپاره یوه مکالمه وټاکئ.',
      noAdminTickets:'د ملاتړ غوښتنه ونه موندل شوه.', emailSaved:'د ملاتړ ایمیل خوندي شو.', telegramSaved:'د ټیلیګرام اړیکه خوندي شوه.',
      sent:'پیغام ولېږل شو.', uploadError:'یوازې JPG، PNG یا WEBP انځورونه تر ۵ MB پورې منل کېږي.',
      signIn:'د ملاتړ لپاره خپل حساب ته ننوځئ.', failed:'ستونزه رامنځته شوه. بیا هڅه وکړئ.',
      aiUnavailable:'د AI ملاتړ لنډمهاله کار نه کوي. وروسته بیا هڅه وکړئ.',
      conversation:'مکالمه', user:'تاسو', admin:'د HEWAD COIN ملاتړ', assistant:'د HEWAD COIN AI',
      startNew:'نوې مکالمه پیل کړئ', chooseImage:'انځور وټاکئ', adminInbox:'د ملاتړ غوښتنې',
      userEmail:'ایمیل', accountId:'د حساب ID', status:'حالت', date:'وروستی فعالیت',
      deleteConversation:'مکالمه حذف کړئ', markClosed:'مکالمه بنده کړئ', reopen:'بیا پرانیستل',
      emailPlaceholder:'support@example.com', usernamePlaceholder:'@hewadcoin_support', phonePlaceholder:'+93…',
      telegramUser:'یوزرنیم', telegramPhone:'موبایل شمېره', noAccess:'تاسو د ملاتړ د مدیریت اجازه نه لرئ.', voiceRecord:"غږ ثبتول", stopRecording:"ثبت بندول", recording:"غږ ثبتېږي", attachMedia:"عکس / غږ نښلول", voiceMessage:"غږیز پیغام", removeAttachment:"ضمیمه لرې کول", mediaHint:"عکس تر ۵ MB · غږ تر ۱۵ MB", mediaError:"JPG، PNG یا WEBP عکس تر ۵ MB، او غږ تر ۱۵ MB پورې وکاروئ.", micError:"مایکروفون ته لاسرسی نشته. د مایکروفون اجازه ورکړئ او خوندي وېب‌سایټ وکاروئ.", audioUnsupported:"دا براوزر د غږ ثبتولو ملاتړ نه کوي.", unread:'نه لوستل شوي'
    },
    fa: {
      support:'مرکز پشتیبانی', supportDesc:'برای ارتباط با پشتیبانی HEWAD COIN یکی از چهار راه رسمی را انتخاب کنید.', telegram:'پشتیبانی تلگرام', email:'پشتیبانی ایمیل', ai:'پشتیبانی هوش مصنوعی', website:'پشتیبانی وب‌سایت',
      telegramDesc:'با پشتیبانی رسمی تلگرام HEWAD COIN تماس بگیرید.', emailDesc:'به ایمیل رسمی پشتیبانی ما پیام بفرستید.',
      aiDesc:'از دستیار هوشمند HEWAD COIN پاسخ سریع بگیرید.', websiteDesc:'مستقیماً با تیم پشتیبانی HEWAD COIN گفتگو کنید.',
      back:'بازگشت به پشتیبانی', history:'تاریخچه گفتگو', newChat:'＋ گفتگوی جدید', send:'ارسال', message:'پیام خود را بنویسید…',
      noChats:'هنوز گفتگویی وجود ندارد.', noMessages:'با ارسال پیام گفتگو را آغاز کنید.',
      noEmail:'ایمیل پشتیبانی هنوز تنظیم نشده است.', noTelegram:'اطلاعات تلگرام هنوز تنظیم نشده است.',
      new:'جدید', read:'خوانده‌شده', sentStatus:'ارسال‌شده', humanSupport:'تماس با پشتیبانی انسانی', replied:'پاسخ داده‌شده', closed:'بسته', closedNotice:'این گفتگو بسته است. برای تماس با پشتیبانی گفتگوی جدید آغاز کنید.', copy:'کاپی', delete:'حذف', close:'بستن',
      websiteTitle:'پشتیبانی وب‌سایت', telegramTitle:'پشتیبانی تلگرام', supportEmail:'ایمیل رسمی پشتیبانی',
      saveEmail:'ذخیره ایمیل پشتیبانی', contactType:'نوع تماس تلگرام', username:'نام کاربری تلگرام',
      phone:'شماره موبایل تلگرام', saveTelegram:'ذخیره اطلاعات تلگرام', search:'جستجوی گفتگوها…',
      all:'همه وضعیت‌ها', open:'جدید', in_progress:'خوانده‌شده', resolved:'پاسخ داده‌شده',
      reply:'پاسخ خود را بنویسید…', attach:'پیوست تصویر', imageOnly:'پیوست تصویر', sending:'در حال ارسال…',
      confirmDelete:'این گفتگو برای همیشه حذف شود؟', confirmMessage:'این پیام حذف شود؟',
      noTickets:'هنوز گفتگوی پشتیبانی وجود ندارد.', selectTicket:'برای خواندن و پاسخ، یک گفتگو انتخاب کنید.',
      noAdminTickets:'درخواست پشتیبانی پیدا نشد.', emailSaved:'ایمیل پشتیبانی ذخیره شد.', telegramSaved:'اطلاعات تلگرام ذخیره شد.',
      sent:'پیام ارسال شد.', uploadError:'فقط تصاویر JPG، PNG یا WEBP تا ۵ مگابایت مجاز است.',
      signIn:'برای استفاده از پشتیبانی وارد حساب شوید.', failed:'مشکلی رخ داد. دوباره تلاش کنید.',
      aiUnavailable:'پشتیبانی هوش مصنوعی موقتاً در دسترس نیست.',
      conversation:'گفتگو', user:'شما', admin:'پشتیبانی HEWAD COIN', assistant:'هوش مصنوعی HEWAD COIN',
      startNew:'گفتگوی جدید آغاز کنید', chooseImage:'انتخاب تصویر', adminInbox:'صندوق پشتیبانی',
      userEmail:'ایمیل', accountId:'شناسه حساب', status:'وضعیت', date:'آخرین فعالیت',
      deleteConversation:'حذف گفتگو', markClosed:'بستن گفتگو', reopen:'بازگشایی',
      emailPlaceholder:'support@example.com', usernamePlaceholder:'@hewadcoin_support', phonePlaceholder:'+93…',
      telegramUser:'نام کاربری', telegramPhone:'شماره موبایل', noAccess:'اجازه مدیریت پشتیبانی را ندارید.', voiceRecord:"ضبط صدا", stopRecording:"توقف ضبط", recording:"در حال ضبط", attachMedia:"پیوست عکس / صدا", voiceMessage:"پیام صوتی", removeAttachment:"حذف پیوست", mediaHint:"تصویر تا ۵ MB · صدا تا ۱۵ MB", mediaError:"تصویر JPG، PNG یا WEBP تا ۵ مگابایت و صدای تا ۱۵ مگابایت مجاز است.", micError:"دسترسی به میکروفون ممکن نیست. اجازه میکروفون را فعال کرده و از وب‌سایت امن استفاده کنید.", audioUnsupported:"این مرورگر از ضبط صدا پشتیبانی نمی‌کند.", unread:'خوانده‌نشده'
    },
    ar: {
      support:'مركز الدعم', supportDesc:'اختر إحدى الطرق الرسمية الأربع للتواصل مع دعم HEWAD COIN.', telegram:'دعم تيليجرام', email:'دعم البريد الإلكتروني', ai:'دعم الذكاء الاصطناعي', website:'دعم الموقع',
      telegramDesc:'تواصل مع دعم HEWAD COIN الرسمي عبر تيليجرام.', emailDesc:'أرسل رسالة إلى بريد الدعم الرسمي.',
      aiDesc:'احصل على إجابات سريعة من مساعد HEWAD COIN الذكي.', websiteDesc:'تحدث مباشرة مع فريق دعم HEWAD COIN.',
      back:'العودة إلى الدعم', history:'سجل المحادثات', newChat:'＋ محادثة جديدة', send:'إرسال', message:'اكتب رسالتك…',
      noChats:'لا توجد محادثات بعد.', noMessages:'ابدأ المحادثة بإرسال رسالة.',
      noEmail:'لم يتم إعداد بريد الدعم بعد.', noTelegram:'لم يتم إعداد تيليجرام الدعم بعد.',
      new:'جديد', read:'مقروء', sentStatus:'تم الإرسال', humanSupport:'التواصل مع الدعم البشري', replied:'تم الرد', closed:'مغلق', closedNotice:'هذه المحادثة مغلقة. ابدأ محادثة جديدة للتواصل مع الدعم.', copy:'نسخ', delete:'حذف', close:'إغلاق',
      websiteTitle:'دعم الموقع', telegramTitle:'دعم تيليجرام', supportEmail:'بريد الدعم الرسمي',
      saveEmail:'حفظ بريد الدعم', contactType:'نوع اتصال تيليجرام', username:'اسم مستخدم تيليجرام',
      phone:'رقم هاتف تيليجرام', saveTelegram:'حفظ جهة اتصال تيليجرام', search:'ابحث في المحادثات…',
      all:'كل الحالات', open:'جديد', in_progress:'مقروء', resolved:'تم الرد',
      reply:'اكتب ردك…', attach:'إرفاق صورة', imageOnly:'مرفق صورة', sending:'جارٍ الإرسال…',
      confirmDelete:'هل تريد حذف هذه المحادثة نهائياً؟', confirmMessage:'هل تريد حذف هذه الرسالة؟',
      noTickets:'لا توجد محادثات دعم بعد.', selectTicket:'اختر محادثة لقراءتها والرد عليها.',
      noAdminTickets:'لم يتم العثور على طلبات دعم.', emailSaved:'تم حفظ بريد الدعم.', telegramSaved:'تم حفظ جهة اتصال تيليجرام.',
      sent:'تم إرسال الرسالة.', uploadError:'يسمح فقط بصور JPG أو PNG أو WEBP حتى 5 ميغابايت.',
      signIn:'يرجى تسجيل الدخول لاستخدام الدعم.', failed:'حدث خطأ. يرجى المحاولة مرة أخرى.',
      aiUnavailable:'دعم الذكاء الاصطناعي غير متاح مؤقتاً.',
      conversation:'محادثة', user:'أنت', admin:'دعم HEWAD COIN', assistant:'مساعد HEWAD COIN',
      startNew:'ابدأ محادثة جديدة', chooseImage:'اختر صورة', adminInbox:'صندوق الدعم',
      userEmail:'البريد الإلكتروني', accountId:'معرّف الحساب', status:'الحالة', date:'آخر نشاط',
      deleteConversation:'حذف المحادثة', markClosed:'إغلاق المحادثة', reopen:'إعادة فتح',
      emailPlaceholder:'support@example.com', usernamePlaceholder:'@hewadcoin_support', phonePlaceholder:'+93…',
      telegramUser:'اسم المستخدم', telegramPhone:'رقم الهاتف', noAccess:'ليس لديك إذن لإدارة الدعم.', voiceRecord:"تسجيل صوت", stopRecording:"إيقاف التسجيل", recording:"جارٍ التسجيل", attachMedia:"إرفاق صورة / صوت", voiceMessage:"رسالة صوتية", removeAttachment:"إزالة المرفق", mediaHint:"صورة حتى 5 MB · صوت حتى 15 MB", mediaError:"صور JPG أو PNG أو WEBP حتى 5 ميغابايت أو صوت حتى 15 ميغابايت.", micError:"الميكروفون غير متاح. اسمح بالوصول إلى الميكروفون واستخدم الموقع الآمن.", audioUnsupported:"هذا المتصفح لا يدعم تسجيل الصوت.", unread:'غير مقروء'
    }
  };
  const t = (key) => (words[lang()] && words[lang()][key]) || words.en[key] || key;
  const isAdmin = () => window.HEWAD_USER_ROLE === 'admin';
  let settings = null;
  let activeTicketId = null;
  let adminTicketId = null;
  let realtimeChannel = null;
  let sendingWebsite = false;
  let sendingAdmin = false;
  let pendingWebsiteFile = null;
  let pendingAdminFile = null;
  let pendingWebsitePreviewUrl = null;
  let pendingAdminPreviewUrl = null;
  let activeVoiceRecorder = null;
  let activeVoiceTarget = null;
  let activeVoiceStream = null;
  let activeVoiceChunks = [];
  let voiceTimer = null;
  let voiceStartedAt = 0;


  function translateSupport(root) {
    (root || document).querySelectorAll('[data-support-i18n]').forEach((node) => {
      node.textContent = t(node.dataset.supportI18n);
    });
    (root || document).querySelectorAll('[data-support-placeholder]').forEach((node) => {
      node.placeholder = t(node.dataset.supportPlaceholder);
    });
  }
  function showUserSupportView(id) {
    ['supportHome','supportWebsiteView'].forEach((viewId) => {
      const node = $(viewId);
      if (node) node.hidden = viewId !== id;
    });
  }
  function showAdminSupportView(id) {
    document.querySelectorAll('#adminPanel .admin-view').forEach((node) => {
      const active = node.id === id;
      node.hidden = !active;
      node.style.display = active ? 'block' : 'none';
    });
    window.scrollTo(0, 0);
  }
  function formatDate(value) {
    if (!value) return '';
    try {
      return new Date(value).toLocaleString(lang() === 'en' ? 'en-GB' : lang(), {
        day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit'
      });
    } catch (_) { return new Date(value).toLocaleString(); }
  }
  function statusText(status) {
    return t(status === 'open' ? 'open' : status === 'in_progress' ? 'in_progress' : status === 'resolved' ? 'resolved' : 'closed');
  }
  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }
  async function loadSettings() {
    const { data, error } = await db.from('support_settings')
      .select('support_email,telegram_contact_type,telegram_contact_value')
      .eq('id', true).maybeSingle();
    if (error) {
      console.warn('Support settings:', error.message);
      return null;
    }
    settings = data || {};
    return settings;
  }
  async function requireSignedIn() {
    const user = await currentUser();
    if (!user) notice(t('signIn'));
    return user;
  }
  function openExternal(url) {
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win) window.location.href = url;
  }

  async function handleSupportAction(action) {
    const user = await requireSignedIn();
    if (!user) return;
    const config = await loadSettings() || {}; // Refresh admin-managed destinations on every click.
    if (action === 'telegram') {
      const value = (config.telegram_contact_value || '').trim();
      if (!value || !config.telegram_contact_type) return notice(t('noTelegram'));
      if (config.telegram_contact_type === 'username') {
        openExternal('https://t.me/' + encodeURIComponent(value.replace(/^@/, '')));
      } else {
        const digits = value.replace(/[^\d]/g, '');
        if (!digits) return notice(t('noTelegram'));
        openExternal('tg://resolve?phone=' + digits);
      }
    } else if (action === 'email') {
      const email = (config.support_email || '').trim();
      if (!email) return notice(t('noEmail'));
      window.location.href = 'mailto:' + email;
    } else if (action === 'ai') {
      // Reuse the existing HEWAD homepage AI assistant; do not create a second AI chat.
      const appWindow = (window.parent && window.parent !== window) ? window.parent : window;
      let aiLauncher = appWindow.document.querySelector('#hewad-ai-help .ha-launch');
      for (let attempt = 0; !aiLauncher && attempt < 12; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 150));
        aiLauncher = appWindow.document.querySelector('#hewad-ai-help .ha-launch');
      }
      if (aiLauncher) aiLauncher.click();
      else notice(t('aiUnavailable'));
    } else if (action === 'website') {
      showUserSupportView('supportWebsiteView');
      await loadUserTickets();
      startRealtime(user);
    }
  }

  function renderConversationList(container, rows, selectedId, onOpen, onDelete) {
    if (!container) return;
    container.replaceChildren();
    if (!rows || !rows.length) {
      container.appendChild(make('div','support-empty',t('noChats')));
      return;
    }
    rows.forEach((row) => {
      const item = make('div','support-history-item' + (row.id === selectedId ? ' is-active' : ''));
      const open = make('button','support-history-open');
      open.type = 'button';
      const title = make('strong','',row.title || row.subject || t('conversation'));
      const meta = make('small','',formatDate(row.updated_at || row.created_at));
      open.append(title,meta);
      open.addEventListener('click',() => onOpen(row.id));
      if (typeof onDelete === 'function') {
        const del = make('button','support-history-delete','🗑️');
        del.type = 'button';
        del.title = t('delete');
        del.setAttribute('aria-label',t('delete'));
        del.addEventListener('click',(event) => {
          event.stopPropagation();
          onDelete(row.id);
        });
        item.append(open,del);
      } else {
        item.append(open);
      }
      container.appendChild(item);
    });
  }

  async function renderMessages(container, rows, mode) {
    if (!container) return;
    container.replaceChildren();
    if (!rows || !rows.length) {
      container.appendChild(make('div','support-empty',t('noMessages')));
      return;
    }
    for (const row of rows) {
      const role = mode === 'ai' ? row.role : row.sender_role;
      const content = mode === 'ai' ? row.content : row.message;
      const mine = mode === 'ai' ? role === 'user' : mode === 'admin' ? role === 'admin' : role === 'member';
      const wrap = make('div','support-message ' + (mine ? 'is-mine' : 'is-theirs'));
      const bubble = make('div','support-bubble');
      if (content) bubble.appendChild(make('p','support-message-text',content));
      if (row.attachment_path) {
        const bucket = row.attachment_path.startsWith('support/') ? 'profile-photos' : 'support-attachments';
        const mediaResult = await db.storage.from(bucket).createSignedUrl(row.attachment_path,3600);
        if (!mediaResult.error && mediaResult.data && mediaResult.data.signedUrl) {
          const mime = String(row.attachment_mime_type || '').toLowerCase();
          if (mime.startsWith('audio/')) {
            const audio = document.createElement('audio');
            audio.src = mediaResult.data.signedUrl;
            audio.controls = true;
            audio.preload = 'metadata';
            audio.className = 'support-attachment-audio';
            audio.setAttribute('aria-label',t('voiceMessage'));
            bubble.appendChild(audio);
          } else {
            const image = document.createElement('img');
            image.src = mediaResult.data.signedUrl;
            image.alt = row.attachment_name || 'Support attachment';
            image.loading = 'lazy';
            image.className = 'support-attachment-image';
            bubble.appendChild(image);
          }
        }
      }
      const footer = make('div','support-message-footer');
      footer.appendChild(make('time','',formatDate(row.created_at)));
      if (mode === 'user' && role === 'member') {
        footer.appendChild(make('span','support-read-status',row.read_at ? '✓✓ ' + t('read') : '✓ ' + t('sentStatus')));
      }
      const copy = make('button','support-copy-button','📋');
      copy.type = 'button';
      copy.title = t('copy');
      copy.setAttribute('aria-label',t('copy'));
      copy.addEventListener('click',async() => {
        try { await navigator.clipboard.writeText(content || ''); notice(t('copy') + ' ✓'); }
        catch (_) { notice(t('failed')); }
      });
      footer.appendChild(copy);
      if (mode === 'website' && role === 'member') {
        const del = make('button','support-copy-button support-message-delete','🗑');
        del.type = 'button';
        del.title = t('delete');
        del.setAttribute('aria-label',t('delete'));
        del.addEventListener('click',() => deleteUserMessage(row.id,row.attachment_path));
        footer.appendChild(del);
      }
      if (mode === 'admin') {
        const del = make('button','support-copy-button','🗑️');
        del.type = 'button';
        del.title = t('delete');
        del.addEventListener('click',() => deleteAdminMessage(row.id,row.attachment_path));
        footer.appendChild(del);
      }
      bubble.appendChild(footer);
      wrap.appendChild(bubble);
      container.appendChild(wrap);
    }
    container.scrollTop = container.scrollHeight;
  }

  async function loadUserTickets() {
    const user = await requireSignedIn();
    if (!user) return;
    const { data, error } = await db.from('support_tickets')
      .select('id,subject,status,created_at,updated_at,user_email')
      .eq('user_id',user.id).order('updated_at',{ascending:false});
    if (error) return notice(error.message || t('failed'));
    const rows = data || [];
    if (!activeTicketId && rows.length) {
      const latestOpen = rows.find((row) => row.status !== 'closed');
      activeTicketId = (latestOpen || rows[0]).id;
    }
    if (activeTicketId && rows.some((row) => row.id === activeTicketId)) {
      await openUserTicket(activeTicketId);
    } else if ($('websiteSupportMessages')) {
      $('websiteSupportMessages').replaceChildren(make('div','support-empty',t('noMessages')));
    }
  }
  async function openUserTicket(id) {
    const user = await requireSignedIn();
    if (!user) return;
    if (activeTicketId !== id) {
      setPendingSupportFile('user',null);
      if ($('websiteSupportImage')) $('websiteSupportImage').value = '';
    }
    activeTicketId = id;
    const { data, error } = await db.from('support_messages')
      .select('id,sender_id,sender_role,message,created_at,read_at,attachment_path,attachment_mime_type,attachment_name')
      .eq('ticket_id',id).order('created_at',{ascending:true});
    if (error) return notice(error.message || t('failed'));
    await renderMessages($('websiteSupportMessages'),data,'website');
    await db.from('support_messages').update({read_at:new Date().toISOString()})
      .eq('ticket_id',id).eq('sender_role','admin').is('read_at',null);
    const { data: tickets } = await db.from('support_tickets')
      .select('id,subject,status,created_at,updated_at,user_email')
      .eq('user_id',user.id).order('updated_at',{ascending:false});
    renderConversationList($('websiteSupportHistoryList'),tickets,id,openUserTicket,null);
    const ticket = (tickets || []).find((item) => item.id === id);
    const composer = $('websiteSupportSend');
    const closed = ticket && ticket.status === 'closed';
    if ($('websiteSupportInput')) $('websiteSupportInput').disabled = !!closed;
    if ($('websiteSupportImage')) $('websiteSupportImage').disabled = !!closed;
    if ($('websiteSupportRecord')) $('websiteSupportRecord').disabled = !!closed;
    if (composer) composer.disabled = !!closed;
    if ($('websiteSupportClosedNotice')) $('websiteSupportClosedNotice').hidden = !closed;
  }
  const IMAGE_TYPES = ['image/jpeg','image/png','image/webp'];
  const AUDIO_TYPES = ['audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav','audio/x-wav','audio/aac'];
  function validateSupportFile(file) {
    if (!file) return;
    const mime = String(file.type || '').split(';')[0].toLowerCase();
    const isImage = IMAGE_TYPES.includes(mime);
    const isAudio = AUDIO_TYPES.includes(mime);
    if ((!isImage && !isAudio) || (isImage && file.size > 5242880) || (isAudio && file.size > 15728640)) {
      throw new Error(t('mediaError'));
    }
  }
  function setPendingSupportFile(target,file) {
    if (target === 'user') pendingWebsiteFile = file;
    else pendingAdminFile = file;
    const label = $(target === 'user' ? 'websiteSupportFileName' : 'adminSupportReplyFileName');
    const input = $(target === 'user' ? 'websiteSupportImage' : 'adminSupportReplyImage');
    const oldPreviewUrl = target === 'user' ? pendingWebsitePreviewUrl : pendingAdminPreviewUrl;
    if (oldPreviewUrl) URL.revokeObjectURL(oldPreviewUrl);
    if (target === 'user') pendingWebsitePreviewUrl = null;
    else pendingAdminPreviewUrl = null;
    if (!label) return;
    label.replaceChildren();
    if (!file) return;
    const isAudio = String(file.type || '').startsWith('audio/');
    const previewUrl = URL.createObjectURL(file);
    if (target === 'user') pendingWebsitePreviewUrl = previewUrl;
    else pendingAdminPreviewUrl = previewUrl;
    const details = make('span','support-file-meta',
      (isAudio ? '🎙 ' : '🖼 ') + file.name + ' · ' + (file.size / 1048576).toFixed(2) + ' MB');
    label.appendChild(details);
    if (isAudio) {
      const audio = document.createElement('audio');
      audio.controls = true;
      audio.preload = 'metadata';
      audio.src = previewUrl;
      audio.className = 'support-pending-preview-audio';
      label.appendChild(audio);
    } else {
      const image = document.createElement('img');
      image.src = previewUrl;
      image.alt = file.name || 'Selected support image';
      image.className = 'support-pending-preview-image';
      label.appendChild(image);
    }
    const remove = make('button','support-remove-attachment','× ' + t('removeAttachment'));
    remove.type = 'button';
    remove.addEventListener('click',() => {
      if (input) input.value = '';
      setPendingSupportFile(target,null);
    });
    label.appendChild(remove);
  }
  function supportFileFor(target) {
    const input = $(target === 'user' ? 'websiteSupportImage' : 'adminSupportReplyImage');
    return (target === 'user' ? pendingWebsiteFile : pendingAdminFile) || (input && input.files && input.files[0]) || null;
  }
  function handleSupportFileChange(target,event) {
    const file = event.target.files && event.target.files[0];
    if (!file) { setPendingSupportFile(target,null); return; }
    try { validateSupportFile(file); setPendingSupportFile(target,file); }
    catch (error) { event.target.value=''; setPendingSupportFile(target,null); notice(error.message || t('mediaError')); }
  }
  function recordingButton(target) {
    return $(target === 'user' ? 'websiteSupportRecord' : 'adminSupportRecord');
  }
  function stopVoiceRecording() {
    if (activeVoiceRecorder && activeVoiceRecorder.state !== 'inactive') activeVoiceRecorder.stop();
  }
  async function toggleVoiceRecording(target) {
    if (activeVoiceRecorder) {
      if (activeVoiceTarget === target) stopVoiceRecording();
      else notice(t('recording') + '…');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      notice(t('audioUnsupported'));
      return;
    }
    if (target === 'admin' && (!isAdmin() || !adminTicketId)) return notice(t('noAccess'));
    const user = await requireSignedIn();
    if (!user) return;
    try {
      activeVoiceStream = await navigator.mediaDevices.getUserMedia({audio:true});
      const preferred = ['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus','audio/mp4'];
      const mimeType = preferred.find((type) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(type));
      activeVoiceRecorder = mimeType ? new MediaRecorder(activeVoiceStream,{mimeType}) : new MediaRecorder(activeVoiceStream);
      activeVoiceTarget = target;
      activeVoiceChunks = [];
      voiceStartedAt = Date.now();
      const button = recordingButton(target);
      if (button) { button.classList.add('is-recording'); button.textContent = '■ ' + t('stopRecording') + ' · 00:00'; }
      activeVoiceRecorder.addEventListener('dataavailable',(event) => {
        if (event.data && event.data.size) activeVoiceChunks.push(event.data);
      });
      activeVoiceRecorder.addEventListener('stop',() => {
        const blob = new Blob(activeVoiceChunks,{type:activeVoiceRecorder.mimeType || 'audio/webm'});
        const mime = blob.type || 'audio/webm';
        const ext = mime.includes('ogg') ? 'ogg' : mime.includes('mp4') ? 'm4a' : mime.includes('mpeg') ? 'mp3' : 'webm';
        const file = new File([blob],'hewad-voice-'+Date.now()+'.'+ext,{type:mime});
        setPendingSupportFile(target,file);
        if (activeVoiceStream) activeVoiceStream.getTracks().forEach((track) => track.stop());
        activeVoiceStream = null;
        activeVoiceRecorder = null;
        activeVoiceTarget = null;
        activeVoiceChunks = [];
        if (voiceTimer) clearInterval(voiceTimer);
        voiceTimer = null;
        const recordButton = recordingButton(target);
        if (recordButton) { recordButton.classList.remove('is-recording'); recordButton.textContent = '🎙 ' + t('voiceRecord'); }
      });
      activeVoiceRecorder.start(300);
      voiceTimer = setInterval(() => {
        const elapsed = Math.floor((Date.now()-voiceStartedAt)/1000);
        const mm = String(Math.floor(elapsed/60)).padStart(2,'0');
        const ss = String(elapsed%60).padStart(2,'0');
        const recordButton = recordingButton(target);
        if (recordButton) recordButton.textContent = '■ ' + t('recording') + ' · ' + mm + ':' + ss;
        if (elapsed >= 120) stopVoiceRecording();
      },1000);
    } catch (error) {
      if (activeVoiceStream) activeVoiceStream.getTracks().forEach((track) => track.stop());
      activeVoiceStream = null;
      activeVoiceRecorder = null;
      activeVoiceTarget = null;
      notice(t('micError'));
      console.warn('Support voice recording:',error);
    }
  }
  async function uploadSupportAttachment(ticketId,file) {
    if (!file) return null;
    validateSupportFile(file);
    const mime = String(file.type || '').split(';')[0].toLowerCase();
    const isAudio = mime.startsWith('audio/');
    const ext = isAudio
      ? (mime.includes('ogg') ? 'ogg' : mime.includes('mp4') ? 'm4a' : mime.includes('mpeg') ? 'mp3' : mime.includes('wav') ? 'wav' : 'webm')
      : (mime === 'image/jpeg' ? 'jpg' : mime === 'image/png' ? 'png' : 'webp');
    const path = ticketId + '/' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.' + ext;
    const { error } = await db.storage.from('support-attachments').upload(path,file,{
      cacheControl:'3600',upsert:false,contentType:mime
    });
    if (error) throw error;
    return {path,mime,name:file.name,size:file.size};
  }
  async function removeSupportAttachment(path) {
    if (!path) return;
    const bucket = path.startsWith('support/') ? 'profile-photos' : 'support-attachments';
    const { error } = await db.storage.from(bucket).remove([path]);
    if (error) throw error;
  }
  async function sendWebsiteMessage() {
    if (sendingWebsite) return;
    const input = $('websiteSupportInput');
    const message = (input && input.value || '').trim();
    const fileInput = $('websiteSupportImage');
    const file = pendingWebsiteFile || (fileInput && fileInput.files && fileInput.files[0]);
    if (!message && !file) return;
    const user = await requireSignedIn();
    if (!user) return;
    sendingWebsite = true;
    const send = $('websiteSupportSend');
    if (send) { send.disabled = true; send.textContent = t('sending'); }
    try {
      let ticketId = activeTicketId;
      if (ticketId) {
        const { data: existing } = await db.from('support_tickets').select('id,status')
          .eq('id',ticketId).eq('user_id',user.id).maybeSingle();
        if (!existing || existing.status === 'closed') {
          ticketId = null;
          activeTicketId = null;
        }
      }
      if (!ticketId) {
        const { data: ticket, error } = await db.from('support_tickets').insert({
          user_id:user.id,subject:'Website Support',message:message || (file && String(file.type).startsWith('audio/') ? t('voiceMessage') : t('imageOnly')),category:'General'
        }).select('id').single();
        if (error) throw error;
        ticketId = ticket.id;
        activeTicketId = ticketId;
      }
      let attachment = null;
      if (file) attachment = await uploadSupportAttachment(ticketId,file);
      const { error: messageError } = await db.from('support_messages').insert({
        ticket_id:ticketId,sender_id:user.id,sender_role:'member',
        message:message || (file && String(file.type).startsWith('audio/') ? t('voiceMessage') : t('imageOnly')),
        attachment_path:attachment && attachment.path,
        attachment_mime_type:attachment && attachment.mime,
        attachment_name:attachment && attachment.name,
        attachment_size_bytes:attachment && attachment.size
      });
      if (messageError) throw messageError;
      await db.from('support_tickets').update({updated_at:new Date().toISOString()})
        .eq('id',ticketId).eq('user_id',user.id);
      if (input) input.value = '';
      if (fileInput) fileInput.value = '';
      setPendingSupportFile('user',null);
      notice(t('sent'));
      await loadUserTickets();
    } catch (error) {
      console.error('Website Support send:',error);
      notice((error && error.message) || t('failed'));
    } finally {
      sendingWebsite = false;
      if (send) { send.disabled = false; send.textContent = t('send'); }
    }
  }
  async function deleteUserTicket(id) {
    // Conversation history is retained; members may remove only their own messages.
    notice(t('noAccess'));
  }
  async function deleteUserMessage(messageId,path) {
    const user = await requireSignedIn();
    if (!user || !activeTicketId) return;
    if (!window.confirm(t('confirmMessage'))) return;
    try {
      if (path) await removeSupportAttachment(path);
      const { error } = await db.from('support_messages').delete()
        .eq('id',messageId).eq('ticket_id',activeTicketId)
        .eq('sender_id',user.id).eq('sender_role','member');
      if (error) throw error;
      await openUserTicket(activeTicketId);
    } catch (error) {
      notice((error && error.message) || t('failed'));
    }
  }

  async function loadAdminTickets() {
    if (!isAdmin()) return notice(t('noAccess'));
    const { data, error } = await db.from('support_tickets')
      .select('id,user_id,user_email,subject,message,status,created_at,updated_at')
      .order('updated_at',{ascending:false});
    if (error) return notice(error.message || t('noAccess'));
    const ticketIds = (data || []).map((row) => row.id);
    const unreadCounts = {};
    if (ticketIds.length) {
      const unread = await db.from('support_messages').select('ticket_id')
        .in('ticket_id',ticketIds).eq('sender_role','member').is('read_at',null);
      if (unread.error) return notice(unread.error.message || t('failed'));
      (unread.data || []).forEach((message) => {
        unreadCounts[message.ticket_id] = (unreadCounts[message.ticket_id] || 0) + 1;
      });
    }
    const userIds = [...new Set((data || []).map((row) => row.user_id))];
    let profileMap = {};
    if (userIds.length) {
      const profiles = await db.from('profiles').select('id,first_name,last_name').in('id',userIds);
      (profiles.data || []).forEach((profile) => {
        profileMap[profile.id] = [profile.first_name,profile.last_name].filter(Boolean).join(' ');
      });
    }
    window.__HEWAD_SUPPORT_ADMIN_TICKETS__ = (data || []).map((row) => ({
      ...row,user_name:profileMap[row.user_id] || row.user_email || row.user_id,
      unread_count:unreadCounts[row.id] || 0
    }));
    renderAdminTicketList();
  }
  function renderAdminTicketList() {
    const container = $('adminSupportTicketList');
    if (!container) return;
    container.replaceChildren();
    const rows = window.__HEWAD_SUPPORT_ADMIN_TICKETS__ || [];
    const query = (($('adminSupportSearch') && $('adminSupportSearch').value) || '').trim().toLowerCase();
    const filter = ($('adminSupportStatus') && $('adminSupportStatus').value) || 'all';
    const filtered = rows.filter((row) => {
      const match = !query || [row.user_name,row.user_email,row.user_id,row.subject].some((v) => String(v || '').toLowerCase().includes(query));
      return match && (filter === 'all' || row.status === filter);
    });
    if (!filtered.length) {
      container.appendChild(make('div','support-empty',t('noAdminTickets')));
      return;
    }
    let previousDay = '';
    filtered.forEach((row) => {
      const dateValue = row.updated_at || row.created_at;
      const dayKey = dateValue ? new Date(dateValue).toLocaleDateString(lang() === 'en' ? 'en-GB' : lang(), {year:'numeric',month:'long',day:'numeric'}) : t('date');
      if (dayKey !== previousDay) {
        container.appendChild(make('div','support-admin-date-heading',dayKey));
        previousDay = dayKey;
      }
      const item = make('button','support-admin-ticket' + (row.id === adminTicketId ? ' is-active' : ''));
      item.type = 'button';
      const head = make('span','support-admin-ticket-head');
      head.appendChild(make('strong','',row.user_name));
      if (row.unread_count > 0) {
        head.appendChild(make('span','support-unread-badge',row.unread_count + ' ' + t('unread')));
      }
      head.appendChild(make('em','support-status status-' + row.status,statusText(row.status)));
      item.append(head);
      item.appendChild(make('small','',row.user_email || row.user_id));
      item.appendChild(make('small','',formatDate(row.updated_at || row.created_at)));
      item.addEventListener('click',() => openAdminTicket(row.id));
      container.appendChild(item);
    });
  }
  async function openAdminTicket(id) {
    if (!isAdmin()) return notice(t('noAccess'));
    if (adminTicketId !== id) {
      setPendingSupportFile('admin',null);
      if ($('adminSupportReplyImage')) $('adminSupportReplyImage').value = '';
    }
    adminTicketId = id;
    let ticket = (window.__HEWAD_SUPPORT_ADMIN_TICKETS__ || []).find((row) => row.id === id);
    if (ticket && ticket.status === 'open') {
      await db.from('support_tickets').update({status:'in_progress',updated_at:new Date().toISOString()}).eq('id',id);
      ticket.status = 'in_progress';
    }
    if ($('adminSupportRecord')) $('adminSupportRecord').disabled = false;
    if ($('adminSupportReplyImage')) $('adminSupportReplyImage').disabled = false;
    if ($('adminSupportReply')) $('adminSupportReply').disabled = false;
    if ($('adminSupportReplySend')) $('adminSupportReplySend').disabled = false;
    const { data, error } = await db.from('support_messages')
      .select('id,sender_id,sender_role,message,created_at,read_at,attachment_path,attachment_mime_type,attachment_name')
      .eq('ticket_id',id).order('created_at',{ascending:true});
    if (error) return notice(error.message || t('failed'));
    await renderMessages($('adminSupportMessages'),data,'admin');
    const { error: readError } = await db.from('support_messages').update({read_at:new Date().toISOString()})
      .eq('ticket_id',id).eq('sender_role','member').is('read_at',null);
    if (readError) console.warn('Support read receipt:',readError.message);
    await loadAdminTickets();
    const updatedTicket = (window.__HEWAD_SUPPORT_ADMIN_TICKETS__ || []).find((row) => row.id === id);
    if ($('adminSupportUserName')) $('adminSupportUserName').textContent = (updatedTicket && updatedTicket.user_name) || t('conversation');
    if ($('adminSupportUserEmail')) $('adminSupportUserEmail').textContent = (updatedTicket && updatedTicket.user_email) || '';
    if ($('adminSupportUserId')) $('adminSupportUserId').textContent = (updatedTicket && updatedTicket.user_id) || '';
    if ($('adminSupportStatusLabel')) $('adminSupportStatusLabel').textContent = statusText(updatedTicket && updatedTicket.status);
    renderAdminTicketList();
  }
  async function sendAdminReply() {
    if (sendingAdmin) return;
    const textValue = ($('adminSupportReply') && $('adminSupportReply').value || '').trim();
    const fileInput = $('adminSupportReplyImage');
    const file = pendingAdminFile || (fileInput && fileInput.files && fileInput.files[0]);
    if ((!textValue && !file) || !adminTicketId) return;
    const user = await requireSignedIn();
    if (!user || !isAdmin()) return notice(t('noAccess'));
    sendingAdmin = true;
    const send = $('adminSupportReplySend');
    if (send) { send.disabled = true; send.textContent = t('sending'); }
    try {
      let attachment = null;
      if (file) attachment = await uploadSupportAttachment(adminTicketId,file);
      const { error } = await db.from('support_messages').insert({
        ticket_id:adminTicketId,sender_id:user.id,sender_role:'admin',
        message:textValue || (file && String(file.type).startsWith('audio/') ? t('voiceMessage') : t('imageOnly')),
        attachment_path:attachment && attachment.path,
        attachment_mime_type:attachment && attachment.mime,
        attachment_name:attachment && attachment.name,
        attachment_size_bytes:attachment && attachment.size
      });
      if (error) throw error;
      const { error: updateError } = await db.from('support_tickets').update({
        admin_reply:textValue,replied_by:user.id,replied_at:new Date().toISOString(),
        status:'resolved',updated_at:new Date().toISOString()
      }).eq('id',adminTicketId);
      if (updateError) throw updateError;
      $('adminSupportReply').value = '';
      if (fileInput) fileInput.value = '';
      setPendingSupportFile('admin',null);
      notice(t('sent'));
      await loadAdminTickets();
      await openAdminTicket(adminTicketId);
    } catch (error) {
      console.error('Admin Support reply:',error);
      notice((error && error.message) || t('failed'));
    } finally {
      sendingAdmin = false;
      if (send) { send.disabled = false; send.textContent = t('send'); }
    }
  }
  async function deleteAdminMessage(messageId,path) {
    if (!window.confirm(t('confirmMessage'))) return;
    if (path) {
      try { await removeSupportAttachment(path); }
      catch (fileError) { return notice(fileError.message || t('failed')); }
    }
    const { error } = await db.from('support_messages').delete().eq('id',messageId);
    if (error) return notice(error.message || t('failed'));
    await openAdminTicket(adminTicketId);
  }
  async function deleteAdminTicket(id) {
    if (!isAdmin() || !window.confirm(t('confirmDelete'))) return;
    const { data: messages } = await db.from('support_messages').select('attachment_path').eq('ticket_id',id);
    const paths = (messages || []).map((row) => row.attachment_path).filter(Boolean);
    if (paths.length) {
      try {
        const legacy = paths.filter((path) => path.startsWith('support/'));
        const modern = paths.filter((path) => !path.startsWith('support/'));
        if (legacy.length) {
          const { error } = await db.storage.from('profile-photos').remove(legacy);
          if (error) throw error;
        }
        if (modern.length) {
          const { error } = await db.storage.from('support-attachments').remove(modern);
          if (error) throw error;
        }
      } catch (fileError) { return notice(fileError.message || t('failed')); }
    }
    const { error } = await db.from('support_tickets').delete().eq('id',id);
    if (error) return notice(error.message || t('failed'));
    if (adminTicketId === id) adminTicketId = null;
    await loadAdminTickets();
    if ($('adminSupportMessages')) $('adminSupportMessages').replaceChildren(make('div','support-empty',t('selectTicket')));
  }
  async function setAdminTicketStatus(status) {
    if (!adminTicketId || !isAdmin()) return;
    const { error } = await db.from('support_tickets')
      .update({status,updated_at:new Date().toISOString()}).eq('id',adminTicketId);
    if (error) return notice(error.message || t('failed'));
    await loadAdminTickets();
    await openAdminTicket(adminTicketId);
  }
  async function copyAdminConversation() {
    if (!adminTicketId) return;
    const { data, error } = await db.from('support_messages')
      .select('sender_role,message,created_at').eq('ticket_id',adminTicketId).order('created_at');
    if (error) return notice(error.message || t('failed'));
    const textValue = (data || []).map((row) => '[' + formatDate(row.created_at) + '] ' +
      (row.sender_role === 'admin' ? t('admin') : t('user')) + ': ' + row.message).join('\n');
    try { await navigator.clipboard.writeText(textValue); notice(t('copy') + ' ✓'); }
    catch (_) { notice(t('failed')); }
  }
  async function saveSupportEmail() {
    const user = await requireSignedIn();
    if (!user || !isAdmin()) return notice(t('noAccess'));
    const email = ($('adminSupportEmailInput') && $('adminSupportEmailInput').value || '').trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return notice('Enter a valid email address.');
    const { error } = await db.from('support_settings').upsert({
      id:true,support_email:email,updated_by:user.id,updated_at:new Date().toISOString()
    },{onConflict:'id'});
    if (error) return notice(error.message || t('failed'));
    await loadSettings();
    notice(t('emailSaved'));
  }
  async function saveTelegramContact() {
    const user = await requireSignedIn();
    if (!user || !isAdmin()) return notice(t('noAccess'));
    const type = $('adminTelegramType') && $('adminTelegramType').value;
    let value = ($('adminTelegramValue') && $('adminTelegramValue').value || '').trim();
    if (type === 'username') value = value.replace(/^@/,'');
    if (type === 'phone') value = value.replace(/[^\d+]/g,'');
    if (!value) return notice(t('noTelegram'));
    if (type === 'username' && !/^[A-Za-z0-9_]{5,32}$/.test(value)) return notice('Enter a valid Telegram username.');
    if (type === 'phone' && !/^\+?\d{7,15}$/.test(value)) return notice('Enter a valid phone number with country code.');
    const { error } = await db.from('support_settings').upsert({
      id:true,telegram_contact_type:type,telegram_contact_value:value,
      updated_by:user.id,updated_at:new Date().toISOString()
    },{onConflict:'id'});
    if (error) return notice(error.message || t('failed'));
    await loadSettings();
    notice(t('telegramSaved'));
  }
  function syncTelegramInput() {
    const type = $('adminTelegramType') && $('adminTelegramType').value;
    const label = $('adminTelegramValueLabel');
    const input = $('adminTelegramValue');
    if (label) label.textContent = type === 'phone' ? t('phone') : t('username');
    if (input) input.placeholder = type === 'phone' ? t('phonePlaceholder') : t('usernamePlaceholder');
  }

  function startRealtime(user) {
    if (!user || realtimeChannel) return;
    realtimeChannel = db.channel('hewad-support-' + user.id)
      .on('postgres_changes',{event:'*',schema:'public',table:'support_messages'},() => {
        if (activeTicketId) openUserTicket(activeTicketId);
        if (adminTicketId && isAdmin()) openAdminTicket(adminTicketId);
        loadUserTickets();
        if (isAdmin()) loadAdminTickets();
      })
      .on('postgres_changes',{event:'*',schema:'public',table:'support_tickets'},() => {
        loadUserTickets();
        if (isAdmin()) loadAdminTickets();
      })
      .subscribe();
  }

  function bindEvents() {
    $('hwcSupportHomeBack')?.addEventListener('click',() => {
      const homeNav = document.querySelector('.dash-bottom-nav [data-hwc-nav-action="home"]');
      if (homeNav) homeNav.click();
      else {
        const supportPage = $('supportPage');
        const dashboardMain = $('dashboardMain');
        if (supportPage) supportPage.classList.remove('active');
        if (dashboardMain) { dashboardMain.hidden = false; dashboardMain.classList.add('active'); }
      }
    });
    document.querySelectorAll('[data-support-action]').forEach((button) => {
      button.addEventListener('click',() => handleSupportAction(button.dataset.supportAction));
    });
    $('websiteSupportBack')?.addEventListener('click',() => showUserSupportView('supportHome'));
    $('websiteSupportNew')?.addEventListener('click',() => {
      activeTicketId = null;
      setPendingSupportFile('user',null);
      if ($('websiteSupportImage')) $('websiteSupportImage').value = '';
      $('websiteSupportInput').disabled = false;
      $('websiteSupportImage').disabled = false;
      $('websiteSupportRecord').disabled = false;
      $('websiteSupportSend').disabled = false;
      $('websiteSupportMessages').replaceChildren(make('div','support-empty',t('noMessages')));
      if ($('websiteSupportClosedNotice')) $('websiteSupportClosedNotice').hidden = true;
      $('websiteSupportInput')?.focus();
    });
    $('websiteSupportSend')?.addEventListener('click',sendWebsiteMessage);
    $('websiteSupportInput')?.addEventListener('keydown',(event) => {
      if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendWebsiteMessage(); }
    });
    $('websiteSupportImage')?.addEventListener('change',(event) => handleSupportFileChange('user',event));
    const userMic = $('websiteSupportRecord');
    if (userMic) {
      // One tap starts recording; the next tap stops and opens a playable preview.
      userMic.addEventListener('click',() => {
        if (!userMic.disabled) toggleVoiceRecording('user');
      });
    }
    $('adminSupportSearch')?.addEventListener('input',renderAdminTicketList);
    $('adminSupportStatus')?.addEventListener('change',renderAdminTicketList);
    $('adminSupportReplySend')?.addEventListener('click',sendAdminReply);
    $('adminSupportReplyImage')?.addEventListener('change',(event) => handleSupportFileChange('admin',event));
    $('adminSupportRecord')?.addEventListener('click',() => toggleVoiceRecording('admin'));
    $('adminSupportReply')?.addEventListener('keydown',(event) => {
      if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendAdminReply(); }
    });
    $('adminSupportCopyAll')?.addEventListener('click',copyAdminConversation);
    $('adminSupportDeleteTicket')?.addEventListener('click',() => adminTicketId && deleteAdminTicket(adminTicketId));
    $('adminSupportCloseTicket')?.addEventListener('click',() => setAdminTicketStatus('closed'));
    $('adminSupportReopenTicket')?.addEventListener('click',() => setAdminTicketStatus('open'));
    $('adminSupportEmailSave')?.addEventListener('click',saveSupportEmail);
    $('adminTelegramType')?.addEventListener('change',syncTelegramInput);
    $('adminTelegramSave')?.addEventListener('click',saveTelegramContact);
    document.querySelectorAll('[data-support-admin-open]').forEach((button) => {
      button.addEventListener('click',async() => {
        if (!isAdmin()) return notice(t('noAccess'));
        if (button.dataset.supportAdminOpen === 'website') {
          showAdminSupportView('adminWebsiteSupport');
          await loadAdminTickets();
        } else if (button.dataset.supportAdminOpen === 'email') {
          showAdminSupportView('adminSupportEmail');
          await loadSettings();
          if ($('adminSupportEmailInput')) $('adminSupportEmailInput').value = (settings && settings.support_email) || '';
        } else {
          showAdminSupportView('adminTelegramSupport');
          await loadSettings();
          if ($('adminTelegramType')) $('adminTelegramType').value = (settings && settings.telegram_contact_type) || 'username';
          if ($('adminTelegramValue')) $('adminTelegramValue').value = (settings && settings.telegram_contact_value) || '';
          syncTelegramInput();
        }
        const user = await currentUser();
        startRealtime(user);
      });
    });
    document.querySelectorAll('[data-support-admin-home]').forEach((button) => {
      button.addEventListener('click',() => showAdminSupportView('adminSupportHome'));
    });
    document.querySelector('[data-admin-open="support"]')?.addEventListener('click',() => {
      if (isAdmin()) showAdminSupportView('adminSupportHome');
    });
    document.querySelector('[data-tab="support"]')?.addEventListener('click',async() => {
      await loadSettings();
      const user = await currentUser();
      startRealtime(user);
    });
    document.addEventListener('hewad-language-changed',() => translateSupport(document));
    translateSupport(document);
  }

  async function init() {
    bindEvents();
    translateSupport(document);
    const user = await currentUser();
    if (user) {
      await loadSettings();
      startRealtime(user);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init);
  else init();
})();