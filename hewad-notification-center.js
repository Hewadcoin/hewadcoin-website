/* HEWAD COIN — Member Notification Center
   Uses the existing public.notifications table and authenticated Supabase session.
   This module only reads notifications and updates their read/delete state. */
(function () {
  'use strict';
  if (window.__HWC_NOTIFICATION_CENTER__) return;
  const page = document.getElementById('notificationsPage');
  const openButton = document.getElementById('hwcNotificationsButton');
  const list = document.getElementById('hwcNotificationsList');
  if (!page || !openButton || !list) return;
  window.__HWC_NOTIFICATION_CENTER__ = true;

  const $ = (id) => document.getElementById(id);
  const pageSize = 40;
  let rows = [];
  let offset = 0;
  let hasMore = false;
  let loading = false;
  let activeUser = null;
  let language = 'en';
  let lastError = '';

  const words = {
    en: {
      backHome:'Back to Home', pageTitle:'NOTIFICATION CENTER',
      pageDesc:'Stay informed about your account activity and important updates.',
      total:'TOTAL', unread:'UNREAD', read:'READ', search:'Search notifications',
      all:'All Notifications', deposits:'Deposits', withdrawals:'Withdrawals',
      other:'Other Notifications', markAll:'Mark All as Read', loading:'Loading your notifications...',
      loadMore:'Load More Notifications', noItems:'No notifications yet',
      noItemsDesc:'New account updates and important activities will appear here.',
      caughtUp:'You’re All Caught Up', caughtUpDesc:'You have read all your notifications.',
      noResults:'No matching notifications', noResultsDesc:'Try changing your search or filter.',
      error:'Notifications could not be loaded. Please try again.',
      retry:'Retry', markRead:'Mark as Read', delete:'Delete',
      statusRead:'READ', statusUnread:'UNREAD', success:'SUCCESS',
      date:'Date', time:'Time', amount:'CREDITED AMOUNT',
      credited:'Successfully credited to your wallet',
      deleted:'Notification deleted.', updated:'Notification marked as read.',
      markAllDone:'All notifications marked as read.',
      failedAction:'This action could not be completed. Please try again.',
      depositApproved:'Your deposit has been successfully approved.',
      withdrawalUpdate:'Your withdrawal status has been updated.',
      balanceDeducted:'An amount has been deducted from your account.',
      balanceAdded:'An amount has been added to your account.',
      today:'Today', yesterday:'Yesterday'
    },
    ps: {
      backHome:'بېرته کورپاڼې ته', pageTitle:'د خبرتیاوو مرکز',
      pageDesc:'د خپل حساب فعالیتونه او مهم تازه معلومات دلته وګورئ.',
      total:'ټولې', unread:'نه لوستل شوې', read:'لوستل شوې', search:'خبرتیاوې ولټوئ',
      all:'ټولې خبرتیاوې', deposits:'ډیپازېټونه', withdrawals:'ویډراوې', other:'نورې خبرتیاوې',
      markAll:'ټولې لوستل شوې نښه کړئ', loading:'ستاسو خبرتیاوې لوډ کېږي...',
      loadMore:'نورې خبرتیاوې ښکاره کړئ', noItems:'تر اوسه خبرتیا نشته',
      noItemsDesc:'د حساب نوي معلومات او مهم فعالیتونه به دلته ښکاره شي.',
      caughtUp:'ټولې خبرتیاوې مو لوستې دي', caughtUpDesc:'اوس د لوستلو لپاره نوې خبرتیا نه لرئ.',
      noResults:'د لټون مطابق خبرتیا ونه موندل شوه', noResultsDesc:'د لټون متن یا فلټر بدل کړئ.',
      error:'خبرتیاوې نه لوډېږي. بیا هڅه وکړئ.', retry:'بیا هڅه',
      markRead:'لوستل شوې نښه کړئ', delete:'حذف', statusRead:'لوستل شوې',
      statusUnread:'نه لوستل شوې', success:'بریالۍ', date:'نېټه', time:'وخت',
      amount:'کریډیټ شوې اندازه', credited:'ستاسو والټ ته په بریالیتوب اضافه شوه',
      deleted:'خبرتیا حذف شوه.', updated:'خبرتیا لوستل شوې نښه شوه.',
      markAllDone:'ټولې خبرتیاوې لوستل شوې نښه شوې.',
      failedAction:'دا کړنه بشپړه نه شوه. بیا هڅه وکړئ.',
      depositApproved:'ستاسو ډیپازېټ په بریالیتوب تایید شو.',
      withdrawalUpdate:'ستاسو د ویډرا حالت تازه شو.',
      balanceDeducted:'ستاسو له حساب څخه یوه اندازه کمه شوې ده.',
      balanceAdded:'ستاسو حساب ته یوه اندازه اضافه شوې ده.',
      today:'نن', yesterday:'پرون'
    },
    fa: {
      backHome:'بازگشت به خانه', pageTitle:'مرکز اعلان‌ها',
      pageDesc:'فعالیت حساب و به‌روزرسانی‌های مهم خود را اینجا دنبال کنید.',
      total:'مجموع', unread:'خوانده‌نشده', read:'خوانده‌شده', search:'جستجوی اعلان‌ها',
      all:'همه اعلان‌ها', deposits:'واریزها', withdrawals:'برداشت‌ها', other:'سایر اعلان‌ها',
      markAll:'همه را خوانده‌شده علامت بزن', loading:'اعلان‌های شما در حال بارگذاری است...',
      loadMore:'نمایش اعلان‌های بیشتر', noItems:'هنوز اعلانی وجود ندارد',
      noItemsDesc:'به‌روزرسانی‌های حساب و فعالیت‌های مهم در اینجا نمایش داده می‌شود.',
      caughtUp:'همه اعلان‌ها را خوانده‌اید', caughtUpDesc:'اعلان خوانده‌نشده‌ای باقی نمانده است.',
      noResults:'اعلانی مطابق جستجو یافت نشد', noResultsDesc:'جستجو یا فیلتر را تغییر دهید.',
      error:'بارگذاری اعلان‌ها ممکن نیست. دوباره تلاش کنید.', retry:'تلاش دوباره',
      markRead:'علامت‌گذاری به‌عنوان خوانده‌شده', delete:'حذف',
      statusRead:'خوانده‌شده', statusUnread:'خوانده‌نشده', success:'موفق',
      date:'تاریخ', time:'زمان', amount:'مقدار واریزشده',
      credited:'با موفقیت به کیف پول شما اضافه شد',
      deleted:'اعلان حذف شد.', updated:'اعلان خوانده‌شده علامت‌گذاری شد.',
      markAllDone:'همه اعلان‌ها خوانده‌شده علامت‌گذاری شدند.',
      failedAction:'این عملیات انجام نشد. دوباره تلاش کنید.',
      depositApproved:'واریز شما با موفقیت تأیید شد.',
      withdrawalUpdate:'وضعیت برداشت شما به‌روزرسانی شد.',
      balanceDeducted:'مقداری از موجودی حساب شما کسر شده است.',
      balanceAdded:'مقداری به موجودی حساب شما اضافه شده است.',
      today:'امروز', yesterday:'دیروز'
    },
    ar: {
      backHome:'العودة إلى الرئيسية', pageTitle:'مركز الإشعارات',
      pageDesc:'تابع نشاط حسابك والتحديثات المهمة هنا.',
      total:'الإجمالي', unread:'غير مقروء', read:'مقروء', search:'البحث في الإشعارات',
      all:'كل الإشعارات', deposits:'الإيداعات', withdrawals:'السحوبات', other:'إشعارات أخرى',
      markAll:'تحديد الكل كمقروء', loading:'جارٍ تحميل إشعاراتك...',
      loadMore:'تحميل المزيد من الإشعارات', noItems:'لا توجد إشعارات بعد',
      noItemsDesc:'ستظهر هنا تحديثات الحساب والأنشطة المهمة.',
      caughtUp:'لقد قرأت جميع الإشعارات', caughtUpDesc:'لا توجد إشعارات جديدة غير مقروءة.',
      noResults:'لا توجد إشعارات مطابقة', noResultsDesc:'غيّر البحث أو عامل التصفية.',
      error:'تعذر تحميل الإشعارات. حاول مرة أخرى.', retry:'إعادة المحاولة',
      markRead:'تحديد كمقروء', delete:'حذف', statusRead:'مقروء',
      statusUnread:'غير مقروء', success:'ناجح', date:'التاريخ', time:'الوقت',
      amount:'المبلغ المضاف', credited:'تمت إضافته بنجاح إلى محفظتك',
      deleted:'تم حذف الإشعار.', updated:'تم تحديد الإشعار كمقروء.',
      markAllDone:'تم تحديد جميع الإشعارات كمقروءة.',
      failedAction:'تعذر إكمال هذا الإجراء. حاول مرة أخرى.',
      depositApproved:'تمت الموافقة على إيداعك بنجاح.',
      withdrawalUpdate:'تم تحديث حالة السحب الخاصة بك.',
      balanceDeducted:'تم خصم مبلغ من رصيد حسابك.',
      balanceAdded:'تمت إضافة مبلغ إلى رصيد حسابك.',
      today:'اليوم', yesterday:'أمس'
    }
  };

  const t = (key) => (words[language] || words.en)[key] || words.en[key] || key;
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[ch]));
  const getLang = () => {
    const lang = (document.documentElement.lang || 'en').toLowerCase().slice(0,2);
    return words[lang] ? lang : 'en';
  };
  function toast(message) {
    if (typeof window.showNotice === 'function') window.showNotice(message);
    else {
      const notice = $('notice');
      if (notice) { notice.textContent = message; notice.classList.add('show'); }
    }
  }
  function applyLanguage() {
    language = getLang();
    page.querySelectorAll('[data-hwc-n-i18n]').forEach((el) => {
      const key = el.getAttribute('data-hwc-n-i18n');
      if (key && t(key)) el.textContent = t(key);
    });
    page.querySelectorAll('[data-hwc-n-placeholder]').forEach((el) => {
      el.placeholder = t(el.getAttribute('data-hwc-n-placeholder'));
    });
    page.querySelector('#hwcNotificationFilter')?.setAttribute('aria-label', t('all'));
    page.querySelector('#hwcNotificationSearch')?.setAttribute('aria-label', t('search'));
    render();
  }
  function isRead(row) {
    if (typeof row.is_read === 'boolean') return row.is_read;
    if (typeof row.read === 'boolean') return row.read;
    if (typeof row.read_at === 'string') return !!row.read_at;
    if (typeof row.status === 'string') return row.status.toLowerCase() === 'read';
    return true;
  }
  function readPatch(row) {
    if (Object.prototype.hasOwnProperty.call(row, 'is_read')) return { is_read: true };
    if (Object.prototype.hasOwnProperty.call(row, 'read')) return { read: true };
    if (Object.prototype.hasOwnProperty.call(row, 'read_at')) return { read_at: new Date().toISOString() };
    if (Object.prototype.hasOwnProperty.call(row, 'status')) return { status: 'read' };
    return null;
  }
  function category(row) {
    const source = [row.notification_type, row.title, row.body].join(' ').toLowerCase();
    if (/\b(withdraw|withdrawal|payout)\b/.test(source)) return 'withdrawal';
    if (/\b(deposit|deposited|credited|credit)\b/.test(source)) return 'deposit';
    return 'other';
  }
  function translatedTitle(value, kind) {
    const source = String(value || 'Notification');
    if (language === 'en') return source;
    const lower = source.toLowerCase();
    if (lower.includes('afn deposit approved') || lower.includes('deposit approved')) return t('depositApproved');
    if (lower.includes('withdraw')) return t('withdrawalUpdate');
    if (lower.includes('balance deducted')) return t('balanceDeducted');
    if (lower.includes('balance added')) return t('balanceAdded');
    if (kind === 'deposit') return t('depositApproved');
    if (kind === 'withdrawal') return t('withdrawalUpdate');
    return source;
  }
  function translatedBody(value, kind) {
    const source = String(value || '');
    if (language === 'en' || !source) return source;
    const lower = source.toLowerCase();
    if (lower.includes('your afn payment was approved') || lower.includes('deposit was approved')) return t('depositApproved');
    if (lower.includes('credited to your wallet')) return t('credited');
    if (lower.includes('withdraw')) return t('withdrawalUpdate');
    if (lower.includes('was deducted from your balance') || lower.includes('deducted from your account')) return t('balanceDeducted');
    if (lower.includes('was added to your balance') || lower.includes('added to your account')) return t('balanceAdded');
    if (kind === 'deposit') return t('depositApproved');
    if (kind === 'withdrawal') return t('withdrawalUpdate');
    return source;
  }
  function amountFrom(row) {
    const source = String(row.body || '');
    const match = source.match(/(?:^|\s)([\d,]+(?:\.\d+)?)\s*(HDC|AFN|USDT|USD)\b/i);
    return match ? (match[1] + ' ' + match[2].toUpperCase()) : '';
  }
  function formatDate(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return { day:'', time:'' };
    const locale = language === 'ps' ? 'ps-AF' : language === 'fa' ? 'fa-AF' : language === 'ar' ? 'ar' : 'en-GB';
    return {
      day: new Intl.DateTimeFormat(locale, { day:'2-digit', month:'long', year:'numeric' }).format(date),
      time: new Intl.DateTimeFormat(locale, { hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:true }).format(date)
    };
  }
  function dayHeading(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return t('today');
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const diff = Math.round((start - day) / 86400000);
    if (diff === 0) return t('today');
    if (diff === 1) return t('yesterday');
    return formatDate(value).day;
  }
  function icon(kind) {
    if (kind === 'deposit') return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/><path d="M4 19h16"/></svg>';
    if (kind === 'withdrawal') return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m-6-6 6 6 6-6"/><path d="M4 5h16"/></svg>';
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4.5 6v5.5c0 4.7 3.2 7.8 7.5 9.5 4.3-1.7 7.5-4.8 7.5-9.5V6L12 3Z"/><path d="M12 8v4m0 3h.01"/></svg>';
  }
  function getCurrentUser() {
    try {
      if (typeof hwcCurrentUser !== 'undefined' && hwcCurrentUser) return Promise.resolve(hwcCurrentUser);
    } catch (_) {}
    try {
      if (typeof hwcSupabase !== 'undefined' && hwcSupabase) {
        return hwcSupabase.auth.getUser().then(({ data, error }) => {
          if (error) throw error;
          return data && data.user ? data.user : null;
        });
      }
    } catch (error) { return Promise.reject(error); }
    return Promise.resolve(null);
  }
  function updateStats() {
    const unread = rows.filter((row) => !isRead(row)).length;
    $('hwcNotificationsTotal').textContent = String(rows.length);
    $('hwcNotificationsUnread').textContent = String(unread);
    $('hwcNotificationsRead').textContent = String(rows.length - unread);
    const badge = $('hwcNotificationCount');
    badge.textContent = unread > 99 ? '99+' : String(unread);
    badge.hidden = unread < 1;
    badge.setAttribute('aria-label', unread + ' ' + t('unread'));
  }
  function filteredRows() {
    const query = ($('hwcNotificationSearch')?.value || '').trim().toLowerCase();
    const filter = $('hwcNotificationFilter')?.value || 'all';
    return rows.filter((row) => {
      const kind = category(row);
      if (filter !== 'all' && kind !== filter) return false;
      if (!query) return true;
      return [row.title, row.body, row.notification_type, row.created_at]
        .some((value) => String(value || '').toLowerCase().includes(query));
    });
  }
  function render() {
    if (!list) return;
    const visible = filteredRows();
    if (loading && !rows.length) {
      list.innerHTML = '<div class="hwc-notification-loading">' + esc(t('loading')) + '</div>';
      return;
    }
    if (lastError && !rows.length) {
      list.innerHTML = '<div class="hwc-notification-empty"><strong>' + esc(t('error')) + '</strong><button type="button" data-notification-action="retry">' + esc(t('retry')) + '</button></div>';
      return;
    }
    if (!rows.length) {
      list.innerHTML = '<div class="hwc-notification-empty"><strong>' + esc(t('noItems')) + '</strong><p>' + esc(t('noItemsDesc')) + '</p></div>';
      $('hwcNotificationsLoadMore').hidden = true;
      return;
    }
    if (!visible.length) {
      list.innerHTML = '<div class="hwc-notification-empty"><strong>' + esc(t('noResults')) + '</strong><p>' + esc(t('noResultsDesc')) + '</p></div>';
      $('hwcNotificationsLoadMore').hidden = true;
      return;
    }
    let previousDay = '';
    const html = visible.map((row) => {
      const kind = category(row);
      const read = isRead(row);
      const date = formatDate(row.created_at || row.inserted_at || row.timestamp);
      const heading = dayHeading(row.created_at || row.inserted_at || row.timestamp);
      const title = translatedTitle(row.title, kind);
      const body = translatedBody(row.body, kind);
      const amount = kind === 'deposit' ? amountFrom(row) : '';
      const showDay = heading !== previousDay;
      previousDay = heading;
      const status = read ? t('statusRead') : t('statusUnread');
      const id = esc(row.id);
      const day = showDay ? '<div class="hwc-notification-day">' + esc(heading) + '</div>' : '';
      return day + '<article class="hwc-notification-card is-' + kind + (read ? ' is-read' : ' is-unread') + '">' +
        '<div class="hwc-notification-card-top"><span class="hwc-notification-kind-icon">' + icon(kind) + '</span><span class="hwc-notification-type">' + esc(String(row.notification_type || kind).replace(/[_-]+/g,' ')) + '</span><span class="hwc-notification-status">' + esc(status) + '</span></div>' +
        '<h3>' + esc(title) + '</h3><p class="hwc-notification-body">' + esc(body) + '</p>' +
        (amount ? '<div class="hwc-notification-amount"><span>' + esc(t('amount')) + '</span><strong>' + esc(amount) + '</strong><small>' + esc(t('credited')) + '</small></div>' : '') +
        '<div class="hwc-notification-meta"><span>' + esc(date.day) + '</span><span>' + esc(date.time) + '</span></div>' +
        '<div class="hwc-notification-actions">' +
        (!read ? '<button type="button" data-notification-action="read" data-notification-id="' + id + '">' + esc(t('markRead')) + '</button>' : '') +
        '<button type="button" class="hwc-notification-delete" data-notification-action="delete" data-notification-id="' + id + '">' + esc(t('delete')) + '</button></div></article>';
    }).join('');
    list.innerHTML = html;
    $('hwcNotificationsLoadMore').hidden = !hasMore || !!$('hwcNotificationSearch').value || $('hwcNotificationFilter').value !== 'all';
    updateStats();
  }
  async function load(reset) {
    if (loading) return;
    if (typeof hwcSupabase === 'undefined' || !hwcSupabase) {
      lastError = 'Supabase client unavailable'; render(); return;
    }
    loading = true;
    lastError = '';
    if (reset) { rows = []; offset = 0; hasMore = false; }
    render();
    try {
      activeUser = await getCurrentUser();
      if (!activeUser || !activeUser.id) throw new Error('Please log in to view notifications.');
      const { data, error } = await hwcSupabase.from('notifications')
        .select('*').eq('user_id', activeUser.id)
        .order('created_at', { ascending: false })
        .range(offset, offset + pageSize - 1);
      if (error) throw error;
      const batch = Array.isArray(data) ? data : [];
      rows = reset ? batch : rows.concat(batch);
      offset = rows.length;
      hasMore = batch.length === pageSize;
    } catch (error) {
      console.error('HEWAD notification center:', error);
      lastError = error && error.message ? error.message : 'Notification load failed';
      if (lastError.includes('Please log in')) toast(lastError);
    } finally {
      loading = false;
      updateStats();
      render();
    }
  }
  async function updateOne(id, action) {
    const row = rows.find((item) => String(item.id) === String(id));
    if (!row || !activeUser) return;
    try {
      if (action === 'read') {
        const patch = readPatch(row);
        if (!patch) { toast(t('failedAction')); return; }
        const { error } = await hwcSupabase.from('notifications').update(patch)
          .eq('id', row.id).eq('user_id', activeUser.id);
        if (error) throw error;
        row.is_read = true;
        if ('read' in row) row.read = true;
        if ('read_at' in row) row.read_at = new Date().toISOString();
        if ('status' in row) row.status = 'read';
        toast(t('updated'));
      } else {
        const { error } = await hwcSupabase.from('notifications').delete()
          .eq('id', row.id).eq('user_id', activeUser.id);
        if (error) throw error;
        rows = rows.filter((item) => String(item.id) !== String(id));
        toast(t('deleted'));
      }
      updateStats();
      render();
    } catch (error) {
      console.error('HEWAD notification action:', error);
      toast(t('failedAction'));
    }
  }
  async function markAllRead() {
    if (!activeUser) return;
    const pending = rows.filter((row) => !isRead(row));
    if (!pending.length) return;
    try {
      for (const row of pending) {
        const patch = readPatch(row);
        if (!patch) continue;
        const { error } = await hwcSupabase.from('notifications').update(patch)
          .eq('id', row.id).eq('user_id', activeUser.id);
        if (error) throw error;
        row.is_read = true;
        if ('read' in row) row.read = true;
        if ('read_at' in row) row.read_at = new Date().toISOString();
        if ('status' in row) row.status = 'read';
      }
      toast(t('markAllDone'));
      updateStats(); render();
    } catch (error) {
      console.error('HEWAD mark all notifications read:', error);
      toast(t('failedAction'));
    }
  }
  function openPage() {
    document.querySelectorAll('#dashboard .dash-subpage').forEach((node) => node.classList.remove('active'));
    page.classList.add('active');
    const memberCard = $('memberCard');
    if (memberCard) memberCard.hidden = true;
    const adminPanel = $('adminPanel');
    if (adminPanel) adminPanel.classList.remove('active');
    const main = $('dashboardMain');
    if (main) main.classList.remove('active');
    page.scrollIntoView({ block:'start', behavior:'smooth' });
    load(true);
  }
  function closePage() {
    page.classList.remove('active');
    const main = $('dashboardMain');
    if (main) main.classList.add('active');
    const memberCard = $('memberCard');
    if (memberCard) memberCard.hidden = false;
    window.scrollTo({ top:0, behavior:'smooth' });
  }

  openButton.addEventListener('click', openPage);
  $('hwcNotificationsBack')?.addEventListener('click', closePage);
  $('hwcNotificationSearch')?.addEventListener('input', render);
  $('hwcNotificationFilter')?.addEventListener('change', render);
  $('hwcMarkAllNotificationsRead')?.addEventListener('click', markAllRead);
  $('hwcNotificationsLoadMore')?.addEventListener('click', () => load(false));
  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-notification-action]');
    if (!button) return;
    const action = button.getAttribute('data-notification-action');
    if (action === 'retry') load(true);
    else updateOne(button.getAttribute('data-notification-id'), action);
  });
  const observer = new MutationObserver(() => {
    const next = getLang();
    if (next !== language) applyLanguage();
  });
  observer.observe(document.documentElement, { attributes:true, attributeFilter:['lang','dir'] });
  applyLanguage();
  getCurrentUser().then((user) => { activeUser = user; }).catch(() => {});
})();