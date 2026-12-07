/* HEWAD COIN — complete-site UI language layer.
   Extends the existing translation handler; preserves all existing feature scripts. */
(function () {
  'use strict';
  if (window.__HEWAD_FULL_SITE_LANGUAGE__) return;
  window.__HEWAD_FULL_SITE_LANGUAGE__ = true;

  var select = document.getElementById('languageSelect');
  var originalApply = window.applyLanguage;
  var supported = ['en', 'ps', 'fa', 'ar'];
  var current = supported.indexOf(document.documentElement.lang) >= 0 ? document.documentElement.lang : 'en';

  /* English source phrase -> Pashto, Dari, and Arabic. */
  var ps = {
    'HEWAD COIN':'HEWAD COIN','HEWAD COIN IS YOUR FUTURE':'HEWAD COIN ستاسو راتلونکی دی','CREATE ACCOUNT':'اکونټ جوړ کړئ','LOGIN':'ننوتل','Continue with Google':'له ګوګل سره دوام','GOLD MEMBER CARD':'د سرو زرو غړیتوب کارت','KYC NOT VERIFIED':'KYC نه دی تایید شوی',
    'IDENTIFICATION':'د پېژندنې معلومات','NAME':'نوم','MEMBER NAME':'د غړي نوم','COUNTRY':'هېواد','Country Code':'د هېواد کوډ','Afghanistan':'افغانستان','CARD NUMBER':'د کارت شمېره',
    'COPY':'کاپي','BALANCE':'بیلانس','CARD CREATED:':'کارت جوړ شوی:','ADD CARD':'کارت زیاتول','DASHBOARD MENU':'د ډشبورډ مېنو',
    'Convert':'تبادله','Send Hewad':'هېواد ولېږئ','Deposit':'زېرمه','Staking':'سټېکینګ','Withdraw':'ایستل','Gift':'ډالۍ','Mining':'استخراج',
    'Ambassador':'استازی','Leaderboard':'مخکښ لېست','AFN Wallet':'د افغانیو والټ','Withdrawal Stats':'د ایستلو احصائیه',
    'Wallet':'والټ','Transactions':'راکړې ورکړې','Social Media':'ټولنیزې رسنۍ','Referral':'ریفرل','WALLET':'والټ',
    'Wallet details and balances will be added in the next development step.':'د والټ جزئیات او بیلانسونه به د پراختیا په بل پړاو کې ورزیات شي.',
    'SUPPORT':'ملاتړ','Support options will be added here in the next development step.':'د ملاتړ اختیارونه به د پراختیا په بل پړاو کې دلته ورزیات شي.',
    'MY PROFILE':'زما پروفایل','Manage your personal information and account':'خپل شخصي معلومات او حساب اداره کړئ','MEMBER PROFILE':'د غړي پروفایل',
    'User Name':'د کارن نوم','＋ Change Photo':'＋ انځور بدلول','Remove Photo':'انځور لرې کول','MY BALANCES':'زما بیلانسونه',
    'PERSONAL INFORMATION':'شخصي معلومات','KYC Verification':'د KYC تصدیق','Identity verification status':'د هویت د تصدیق حالت',
    'Not Verified':'نه دی تایید شوی','Invited By':'بلونکی','Your referral information':'ستاسو د ریفرل معلومات','Not Available':'شتون نه لري',
    'Link Telegram':'ټیلیګرام ونښلوئ','Connect your Telegram account':'خپل ټیلیګرام حساب ونښلوئ','Not Linked':'نه دی نښلول شوی',
    'Theme':'بڼه','Customize your appearance':'د خپلې پاڼې بڼه بدله کړئ','Light Mode':'روښانه بڼه','ACCOUNT SETTINGS':'د حساب تنظیمات',
    'Change Password':'پاسورډ بدلول','Update your account security':'د خپل حساب امنیت تازه کړئ','Change Email':'ایمیل بدلول',
    'Update your email address':'خپل ایمیل پته تازه کړئ','Change Phone Number':'د ټیلیفون شمېره بدلول','Update your contact number':'د اړیکې شمېره تازه کړئ',
    'ABOUT & ACCOUNT':'د حساب په اړه','About Us':'زموږ په اړه','Learn more about HEWAD COIN':'د HEWAD COIN په اړه نور معلومات',
    'Privacy Policy':'د محرمیت تګلاره','How your information is handled':'ستاسو معلومات څنګه کارول کېږي','Logout':'وتل',
    'Sign out of your account':'له خپل حساب څخه ووځئ','Delete Account':'حساب ړنګول','Request permanent account deletion':'د حساب د تلپاتې ړنګولو غوښتنه',
    'HEWAD COIN · DIGITAL FINANCE':'HEWAD COIN · ډیجیټلي مالي خدمتونه','Control Panel':'د کنټرول پینل','Manage your platform':'خپل پلېټفارم اداره کړئ',
    'User Management':'د کاروونکو اداره','KYC Status':'د KYC حالت','Notifications':'خبرتیاوې','More management tools can be added here.':'نورې مدیریتي وسیلې دلته ورزیاتېدای شي.',
    '‹ Control Panel':'‹ د کنټرول پینل','Search and manage platform users.':'د پلېټفارم کاروونکي ولټوئ او اداره یې کړئ.',
    'Search by':'لټون د','Referral Code':'د ریفرل کوډ','Card Number':'د کارت شمېره','Email Address':'ایمیل پته','Search':'لټون',
    'All Users':'ټول کاروونکي','10 users per page':'په هره پاڼه کې ۱۰ کاروونکي','No user records available':'د کاروونکو معلومات نشته',
    'User records will appear here when the secure user database is connected.':'د خوندي ډیټابېس له نښلېدو وروسته به د کاروونکو معلومات دلته ښکاره شي.',
    'Previous':'مخکینی','Page 1':'۱ پاڼه','Next':'بل','Review and manage all KYC applications by status.':'د KYC ټول غوښتنلیکونه د حالت له مخې وګورئ او اداره یې کړئ.',
    'KYC Requests':'د KYC غوښتنې','KYC Approved':'تایید شوي KYC','KYC Rejected':'رد شوي KYC','‹ KYC Status':'‹ د KYC حالت',
    'No KYC applications':'د KYC غوښتنلیکونه نشته','KYC application records will appear here after the secure backend is connected.':'د خوندي بیک‌اېنډ له نښلېدو وروسته به د KYC غوښتنلیکونه دلته ښکاره شي.',
    'All platform notifications in one place.':'د پلېټفارم ټولې خبرتیاوې په یوه ځای کې.','No notifications yet':'تر اوسه خبرتیا نشته',
    'Dashboard':'ډشبورډ','Profile':'پروفایل','Support':'ملاتړ','Control':'کنټرول',
    'Please log in first.':'لومړی خپل حساب ته ننوځئ.','Loading…':'...لوډ کېږي','Loading wallet information…':'د والټ معلومات لوډ کېږي...',
    'No transactions yet.':'تر اوسه راکړه ورکړه نشته.','No invited members yet.':'تر اوسه مو څوک نه دي بللي.',
    'Your referral code':'ستاسو د ریفرل کوډ','Invited members':'بلل شوي غړي','Share your personal invitation link.':'خپل ځانګړی د بلنې لینک شریک کړئ.',
    'Copy invitation link':'د بلنې لینک کاپي کړئ','Invited members':'بلل شوي غړي','Referral link copied.':'د ریفرل لینک کاپي شو.',
    'Subject':'موضوع','Message':'پیغام','SEND MESSAGE':'پیغام ولېږئ','MY SUPPORT REQUESTS':'زما د ملاتړ غوښتنې',
    'What do you need help with?':'په څه برخه کې مرستې ته اړتیا لرئ؟','Describe your issue':'خپله ستونزه تشریح کړئ',
    'No support requests yet.':'تر اوسه د ملاتړ غوښتنه نشته.','Your support request has been sent.':'ستاسو د ملاتړ غوښتنه ولېږل شوه.',
    'Read':'لوستل شوی','New':'نوی','No notifications yet.':'تر اوسه خبرتیا نشته.'
  };
  var fa = {
    'HEWAD COIN IS YOUR FUTURE':'HEWAD COIN آینده شماست','CREATE ACCOUNT':'ایجاد حساب','LOGIN':'ورود','Continue with Google':'ادامه با گوگل','GOLD MEMBER CARD':'کارت عضویت طلایی','KYC NOT VERIFIED':'KYC تأیید نشده','IDENTIFICATION':'مشخصات هویتی','NAME':'نام','MEMBER NAME':'نام عضو','COUNTRY':'کشور','Country Code':'کد کشور','Afghanistan':'افغانستان','CARD NUMBER':'شماره کارت',
    'COPY':'کاپی','BALANCE':'موجودی','CARD CREATED:':'تاریخ ایجاد کارت:','ADD CARD':'افزودن کارت','DASHBOARD MENU':'منوی داشبورد',
    'Convert':'تبدیل','Send Hewad':'ارسال هیواد','Deposit':'سپرده','Staking':'استیکینگ','Withdraw':'برداشت','Gift':'هدیه','Mining':'استخراج',
    'Ambassador':'سفیر','Leaderboard':'جدول برترین‌ها','AFN Wallet':'کیف پول افغانی','Withdrawal Stats':'آمار برداشت',
    'Wallet':'کیف پول','Transactions':'تراکنش‌ها','Social Media':'شبکه‌های اجتماعی','Referral':'معرفی','WALLET':'کیف پول',
    'Wallet details and balances will be added in the next development step.':'جزئیات و موجودی کیف پول در مرحله بعدی توسعه اضافه می‌شود.',
    'SUPPORT':'پشتیبانی','Support options will be added here in the next development step.':'گزینه‌های پشتیبانی در مرحله بعدی توسعه در اینجا اضافه می‌شود.',
    'MY PROFILE':'پروفایل من','Manage your personal information and account':'اطلاعات شخصی و حساب خود را مدیریت کنید','MEMBER PROFILE':'پروفایل عضو',
    'User Name':'نام کاربری','＋ Change Photo':'＋ تغییر عکس','Remove Photo':'حذف عکس','MY BALANCES':'موجودی‌های من',
    'PERSONAL INFORMATION':'اطلاعات شخصی','KYC Verification':'تأیید هویت KYC','Identity verification status':'وضعیت تأیید هویت',
    'Not Verified':'تأیید نشده','Invited By':'دعوت‌شده توسط','Your referral information':'اطلاعات معرفی شما','Not Available':'در دسترس نیست',
    'Link Telegram':'اتصال تلگرام','Connect your Telegram account':'حساب تلگرام خود را متصل کنید','Not Linked':'متصل نشده',
    'Theme':'پوسته','Customize your appearance':'ظاهر خود را سفارشی کنید','Light Mode':'حالت روشن','ACCOUNT SETTINGS':'تنظیمات حساب',
    'Change Password':'تغییر رمز عبور','Update your account security':'امنیت حساب خود را به‌روزرسانی کنید','Change Email':'تغییر ایمیل',
    'Update your email address':'نشانی ایمیل خود را به‌روزرسانی کنید','Change Phone Number':'تغییر شماره تلفن','Update your contact number':'شماره تماس خود را به‌روزرسانی کنید',
    'ABOUT & ACCOUNT':'درباره و حساب','About Us':'درباره ما','Learn more about HEWAD COIN':'درباره HEWAD COIN بیشتر بدانید',
    'Privacy Policy':'سیاست حفظ حریم خصوصی','How your information is handled':'نحوه استفاده از اطلاعات شما','Logout':'خروج',
    'Sign out of your account':'از حساب خود خارج شوید','Delete Account':'حذف حساب','Request permanent account deletion':'درخواست حذف دائمی حساب',
    'HEWAD COIN · DIGITAL FINANCE':'HEWAD COIN · امور مالی دیجیتال','Control Panel':'پنل مدیریت','Manage your platform':'پلتفرم خود را مدیریت کنید',
    'User Management':'مدیریت کاربران','KYC Status':'وضعیت KYC','Notifications':'اعلان‌ها','More management tools can be added here.':'ابزارهای مدیریتی بیشتر می‌توانند در اینجا اضافه شوند.',
    '‹ Control Panel':'‹ پنل مدیریت','Search and manage platform users.':'کاربران پلتفرم را جستجو و مدیریت کنید.',
    'Search by':'جستجو بر اساس','Referral Code':'کد معرفی','Card Number':'شماره کارت','Email Address':'نشانی ایمیل','Search':'جستجو',
    'All Users':'همه کاربران','10 users per page':'۱۰ کاربر در هر صفحه','No user records available':'اطلاعات کاربری موجود نیست',
    'User records will appear here when the secure user database is connected.':'پس از اتصال پایگاه داده امن، اطلاعات کاربران در اینجا نمایش داده می‌شود.',
    'Previous':'قبلی','Page 1':'صفحه ۱','Next':'بعدی','Review and manage all KYC applications by status.':'همه درخواست‌های KYC را بر اساس وضعیت بررسی و مدیریت کنید.',
    'KYC Requests':'درخواست‌های KYC','KYC Approved':'KYC تأیید شده','KYC Rejected':'KYC رد شده','‹ KYC Status':'‹ وضعیت KYC',
    'No KYC applications':'درخواست KYC وجود ندارد','KYC application records will appear here after the secure backend is connected.':'پس از اتصال بک‌اند امن، سوابق درخواست‌های KYC در اینجا نمایش داده می‌شود.',
    'All platform notifications in one place.':'همه اعلان‌های پلتفرم در یک مکان.','No notifications yet':'هنوز اعلانی وجود ندارد',
    'Dashboard':'داشبورد','Profile':'پروفایل','Support':'پشتیبانی','Control':'مدیریت',
    'Please log in first.':'لطفاً ابتدا وارد حساب شوید.','Loading…':'در حال بارگذاری…','Loading wallet information…':'در حال بارگذاری اطلاعات کیف پول…',
    'No transactions yet.':'هنوز تراکنشی وجود ندارد.','No invited members yet.':'هنوز عضوی دعوت نکرده‌اید.',
    'Your referral code':'کد معرفی شما','Invited members':'اعضای دعوت‌شده','Share your personal invitation link.':'پیوند دعوت شخصی خود را به اشتراک بگذارید.',
    'Copy invitation link':'کپی پیوند دعوت','Referral link copied.':'پیوند معرفی کپی شد.',
    'Subject':'موضوع','Message':'پیام','SEND MESSAGE':'ارسال پیام','MY SUPPORT REQUESTS':'درخواست‌های پشتیبانی من',
    'What do you need help with?':'به چه کمکی نیاز دارید؟','Describe your issue':'مشکل خود را توضیح دهید',
    'No support requests yet.':'هنوز درخواست پشتیبانی ندارید.','Your support request has been sent.':'درخواست پشتیبانی شما ارسال شد.',
    'Read':'خوانده‌شده','New':'جدید'
  };
  Object.assign(fa, {
    'MY WALLET':'کیف پول من','HEWAD COIN BALANCES':'موجودی‌های HEWAD COIN','WALLET SERVICES':'خدمات کیف پول',
    'DEPOSIT HDC':'واریز HDC','DEPOSIT AFN':'واریز افغانی','DEPOSIT USDT':'واریز USDT','TRANSACTIONS':'تراکنش‌ها',
    'RECEIVE HDC':'دریافت HDC','RECEIVE DETAILS':'جزئیات دریافت','YOUR CARD NUMBER':'شماره کارت شما','YOUR EMAIL ADDRESS':'آدرس ایمیل شما',
    'CARD NUMBER':'شماره کارت','EMAIL ADDRESS':'آدرس ایمیل','COPY':'کاپی','REFRESH':'تازه‌سازی','ALL':'همه',
    'DASHBOARD':'داشبورد','← DASHBOARD':'← داشبورد','← WALLET':'← کیف پول','WALLET':'کیف پول',
    'HEWAD STAKING':'استیکینگ HEWAD','AVAILABLE HDC BALANCE':'موجودی قابل استفاده HDC','TOTAL STAKED':'مجموع استیک‌شده',
    'ACTIVE POSITIONS':'موقعیت‌های فعال','NET RETURN':'سود خالص','TOTAL LOSS':'مجموع زیان','MY POSITIONS':'موقعیت‌های من',
    'PROFIT HISTORY':'تاریخچه سود','STAKE HDC':'استیک HDC','STAKE NOW':'اکنون استیک کنید','MAX':'حداکثر',
    'POSITION MANAGEMENT':'مدیریت موقعیت','STAKE DATE':'تاریخ استیک','EXPIRY DATE':'تاریخ پایان','STAKED COINS':'سکه‌های استیک‌شده',
    'PROFIT':'سود','LOSS':'زیان','LOCKED':'قفل‌شده','UNLOCK':'بازکردن قفل','REMAINING LOCK DAYS':'روزهای باقی‌مانده قفل',
    'AMOUNT':'مقدار','WITHDRAW':'برداشت','WITHDRAWAL':'برداشت','DEPOSIT':'واریز','PENDING':'در انتظار',
    'APPROVED':'تأیید شده','REJECTED':'رد شده','COMPLETED':'تکمیل شده','CANCEL':'لغو','SUBMIT':'ثبت',
    'CONFIRM':'تأیید','BACK':'بازگشت','SAVE':'ذخیره','CLOSE':'بستن','STATUS':'وضعیت','DATE':'تاریخ',
    'Loading transactions…':'در حال بارگذاری تراکنش‌ها…','No transactions yet.':'هنوز تراکنشی وجود ندارد.',
    'Your account is not active.':'حساب شما فعال نیست.','Please sign in first.':'لطفاً ابتدا وارد حساب شوید.',
    'Your wallet balances':'موجودی‌های کیف پول شما','WALLET BALANCE':'موجودی کیف پول'
  });
  var ar = {
    'HEWAD COIN IS YOUR FUTURE':'HEWAD COIN هو مستقبلك','CREATE ACCOUNT':'إنشاء حساب','LOGIN':'تسجيل الدخول','Continue with Google':'المتابعة باستخدام Google','GOLD MEMBER CARD':'بطاقة العضوية الذهبية','KYC NOT VERIFIED':'لم يتم التحقق من KYC','IDENTIFICATION':'بيانات التعريف','NAME':'الاسم','MEMBER NAME':'اسم العضو','COUNTRY':'الدولة','Country Code':'رمز الدولة','Afghanistan':'أفغانستان','CARD NUMBER':'رقم البطاقة',
    'COPY':'نسخ','BALANCE':'الرصيد','CARD CREATED:':'تاريخ إنشاء البطاقة:','ADD CARD':'إضافة بطاقة','DASHBOARD MENU':'قائمة لوحة التحكم',
    'Convert':'تحويل','Send Hewad':'إرسال هيواد','Deposit':'إيداع','Staking':'التخزين','Withdraw':'سحب','Gift':'هدية','Mining':'التعدين',
    'Ambassador':'سفير','Leaderboard':'قائمة المتصدرين','AFN Wallet':'محفظة الأفغاني','Withdrawal Stats':'إحصائيات السحب',
    'Wallet':'المحفظة','Transactions':'المعاملات','Social Media':'وسائل التواصل','Referral':'الإحالة','WALLET':'المحفظة',
    'Wallet details and balances will be added in the next development step.':'ستتم إضافة تفاصيل المحفظة والأرصدة في مرحلة التطوير التالية.',
    'SUPPORT':'الدعم','Support options will be added here in the next development step.':'ستتم إضافة خيارات الدعم هنا في مرحلة التطوير التالية.',
    'MY PROFILE':'ملفي الشخصي','Manage your personal information and account':'إدارة معلوماتك الشخصية وحسابك','MEMBER PROFILE':'ملف العضو',
    'User Name':'اسم المستخدم','＋ Change Photo':'＋ تغيير الصورة','Remove Photo':'إزالة الصورة','MY BALANCES':'أرصدتي',
    'PERSONAL INFORMATION':'المعلومات الشخصية','KYC Verification':'التحقق من الهوية KYC','Identity verification status':'حالة التحقق من الهوية',
    'Not Verified':'لم يتم التحقق','Invited By':'تمت دعوتك بواسطة','Your referral information':'معلومات الإحالة الخاصة بك','Not Available':'غير متاح',
    'Link Telegram':'ربط تيليجرام','Connect your Telegram account':'اربط حساب تيليجرام الخاص بك','Not Linked':'غير مرتبط',
    'Theme':'المظهر','Customize your appearance':'تخصيص مظهرك','Light Mode':'الوضع الفاتح','ACCOUNT SETTINGS':'إعدادات الحساب',
    'Change Password':'تغيير كلمة المرور','Update your account security':'تحديث أمان حسابك','Change Email':'تغيير البريد الإلكتروني',
    'Update your email address':'تحديث عنوان بريدك الإلكتروني','Change Phone Number':'تغيير رقم الهاتف','Update your contact number':'تحديث رقم الاتصال',
    'ABOUT & ACCOUNT':'حول الحساب','About Us':'من نحن','Learn more about HEWAD COIN':'تعرف على HEWAD COIN أكثر',
    'Privacy Policy':'سياسة الخصوصية','How your information is handled':'كيفية التعامل مع معلوماتك','Logout':'تسجيل الخروج',
    'Sign out of your account':'الخروج من حسابك','Delete Account':'حذف الحساب','Request permanent account deletion':'طلب حذف الحساب نهائياً',
    'HEWAD COIN · DIGITAL FINANCE':'HEWAD COIN · التمويل الرقمي','Control Panel':'لوحة التحكم','Manage your platform':'إدارة منصتك',
    'User Management':'إدارة المستخدمين','KYC Status':'حالة KYC','Notifications':'الإشعارات','More management tools can be added here.':'يمكن إضافة المزيد من أدوات الإدارة هنا.',
    '‹ Control Panel':'‹ لوحة التحكم','Search and manage platform users.':'ابحث عن مستخدمي المنصة وأدرهم.',
    'Search by':'البحث حسب','Referral Code':'رمز الإحالة','Card Number':'رقم البطاقة','Email Address':'عنوان البريد الإلكتروني','Search':'بحث',
    'All Users':'جميع المستخدمين','10 users per page':'١٠ مستخدمين في كل صفحة','No user records available':'لا توجد سجلات للمستخدمين',
    'User records will appear here when the secure user database is connected.':'ستظهر سجلات المستخدمين هنا بعد ربط قاعدة البيانات الآمنة.',
    'Previous':'السابق','Page 1':'الصفحة ١','Next':'التالي','Review and manage all KYC applications by status.':'راجع وأدر جميع طلبات KYC حسب الحالة.',
    'KYC Requests':'طلبات KYC','KYC Approved':'KYC معتمد','KYC Rejected':'KYC مرفوض','‹ KYC Status':'‹ حالة KYC',
    'No KYC applications':'لا توجد طلبات KYC','KYC application records will appear here after the secure backend is connected.':'ستظهر سجلات طلبات KYC هنا بعد ربط النظام الخلفي الآمن.',
    'All platform notifications in one place.':'جميع إشعارات المنصة في مكان واحد.','No notifications yet':'لا توجد إشعارات بعد',
    'Dashboard':'لوحة التحكم','Profile':'الملف الشخصي','Support':'الدعم','Control':'الإدارة',
    'Please log in first.':'يرجى تسجيل الدخول أولاً.','Loading…':'جارٍ التحميل…','Loading wallet information…':'جارٍ تحميل معلومات المحفظة…',
    'No transactions yet.':'لا توجد معاملات بعد.','No invited members yet.':'لم تقم بدعوة أي أعضاء بعد.',
    'Your referral code':'رمز الإحالة الخاص بك','Invited members':'الأعضاء المدعوون','Share your personal invitation link.':'شارك رابط الدعوة الشخصي الخاص بك.',
    'Copy invitation link':'نسخ رابط الدعوة','Referral link copied.':'تم نسخ رابط الإحالة.',
    'Subject':'الموضوع','Message':'الرسالة','SEND MESSAGE':'إرسال الرسالة','MY SUPPORT REQUESTS':'طلبات الدعم الخاصة بي',
    'What do you need help with?':'ما المساعدة التي تحتاجها؟','Describe your issue':'اشرح مشكلتك',
    'No support requests yet.':'لا توجد طلبات دعم بعد.','Your support request has been sent.':'تم إرسال طلب الدعم الخاص بك.',
    'Read':'مقروء','New':'جديد'
  };
  Object.assign(ps, {
    'AFN WALLET':'د افغانیو والټ','AFN Wallet':'د افغانیو والټ','MY AFN BALANCE':'زما د افغانیو بیلانس','AFN BALANCE':'د افغانیو بیلانس',
    'Deposit AFN':'افغانۍ زېرمه کړئ','Withdraw AFN':'افغانۍ وباسئ','Deposit History':'د زېرمه کولو تاریخچه','Withdrawal History':'د ایستلو تاریخچه',
    'All Transactions':'ټولې راکړې ورکړې','Account Activity':'د حساب فعالیت','Available AFN Balance':'د افغانیو موجود بیلانس',
    'Swap':'تبادله','Convert':'تبادله','CURRENCY EXCHANGE':'د اسعارو تبادله','MY BALANCES':'زما بیلانسونه','USD BALANCE':'د ډالرو بیلانس',
    'HEWAD COIN BALANCE':'د هیواد کوین بیلانس','FROM':'څخه','TO':'ته','AMOUNT':'اندازه','MAX':'ټول','CONTINUE':'دوام',
    'CONFIRM CONVERSION':'د تبادلې تایید','CONVERSION SUCCESSFUL':'تبادله بریالۍ شوه','Your wallet balances have been updated.':'ستاسو د والټ بیلانسونه تازه شول.',
    'Mining':'ماینینګ','Tap to Mine HDC':'د HDC ترلاسه کولو لپاره کېکاږئ','Your HDC Wallet Balance':'ستاسو د HDC والټ بیلانس','Tap to Mine':'د ماین لپاره کېکاږئ',
    'Daily Mining Goal':'د ماین ورځنی هدف','Mining Statistics':'د ماین احصائیه','Total Taps':'ټول کېکاږل','Total Mined':'ټول ترلاسه شوي',
    'Completed Cycles':'بشپړ شوي دورې','Remaining Taps':'پاتې کېکاږل','Loading Mining…':'ماینینګ چمتو کېږي…','Mining unavailable':'ماینینګ اوس شتون نه لري',
    'Please sign in to your HEWAD COIN account.':'مهرباني وکړئ خپل HEWAD COIN حساب ته ننوځئ.','Loading wallet information…':'د والټ معلومات لوډ کېږي…',
    'Pending':'تر کار لاندې','Approved':'تایید شوی','Rejected':'رد شوی','Completed':'بشپړ شوی','Processing…':'تر پروسس لاندې…',
    'Search':'لټون','Filter':'فلټر','Save':'ثبت','Cancel':'لغوه','Close':'بندول','Back':'بېرته','Next':'بل','Previous':'مخکینی',
    'Notifications':'خبرتیاوې','Change language':'ژبه بدله کړئ','Light Mode':'روښانه بڼه','Dark Mode':'تیاره بڼه','Home':'کور',
    'Support':'ملاتړ','Profile':'پروفایل','Control':'کنټرول','Transactions':'راکړې ورکړې','Referral':'ریفرل','Ambassador':'استازی',
    'Social Media':'ټولنیزې رسنۍ','Gift':'ډالۍ','Send Hewad':'هیواد ولېږئ','Deposit':'زېرمه','Withdraw':'ایستل','Staking':'سټېکینګ',
    'Position Management':'د پوزیشنونو مدیریت','Recipient account':'د ترلاسه کوونکي حساب','Recipient Card Number':'د ترلاسه کوونکي کارت شمېره','Full Name':'بشپړ نوم',
    'OUTGOING':'لېږل شوي','INCOME':'عاید','All Statistics':'ټولې احصائیې','Admin List':'د اډمینونو لېست','Account Status':'د حساب حالت',
    'KYC REQUIRED':'KYC اړین دی','Not issued':'نه دی صادر شوی','OFF':'بند','ACTIVE':'فعال','BEP20':'BEP20 شبکه',
    'Please enter a valid email address.':'مهرباني وکړئ سم ایمیل ادرس ولیکئ.','Mobile number is valid.':'د موبایل شمېره سمه ده.',
    'Password must be at least 8 characters.':'پاسورډ باید لږ تر لږه ۸ توري ولري.','Please try again.':'مهرباني وکړئ بیا هڅه وکړئ.',
    'Deposit could not open. Please refresh and try again.':'د زېرمه کولو پاڼه نه پرانیستل کېږي. مهرباني وکړئ پاڼه تازه کړئ او بیا هڅه وکړئ.'
  });
  Object.assign(fa, {
    'AFN WALLET':'کیف پول افغانی','AFN Wallet':'کیف پول افغانی','MY AFN BALANCE':'موجودی افغانی من','AFN BALANCE':'موجودی افغانی',
    'Deposit AFN':'واریز افغانی','Withdraw AFN':'برداشت افغانی','Deposit History':'تاریخچه واریز','Withdrawal History':'تاریخچه برداشت',
    'All Transactions':'همه تراکنش‌ها','Account Activity':'فعالیت حساب','Available AFN Balance':'موجودی قابل برداشت افغانی',
    'Swap':'تبدیل','Convert':'تبدیل','CURRENCY EXCHANGE':'تبدیل ارز','MY BALANCES':'موجودی‌های من','USD BALANCE':'موجودی دالر',
    'HEWAD COIN BALANCE':'موجودی هیواد کوین','FROM':'از','TO':'به','AMOUNT':'مقدار','MAX':'حداکثر','CONTINUE':'ادامه',
    'CONFIRM CONVERSION':'تأیید تبدیل','CONVERSION SUCCESSFUL':'تبدیل موفقانه انجام شد','Your wallet balances have been updated.':'موجودی کیف پول شما به‌روزرسانی شد.',
    'Mining':'استخراج','Tap to Mine HDC':'برای استخراج HDC لمس کنید','Your HDC Wallet Balance':'موجودی کیف پول HDC شما','Tap to Mine':'برای استخراج لمس کنید',
    'Daily Mining Goal':'هدف روزانه استخراج','Mining Statistics':'آمار استخراج','Total Taps':'مجموع لمس‌ها','Total Mined':'مجموع استخراج‌شده',
    'Completed Cycles':'دوره‌های تکمیل‌شده','Remaining Taps':'لمس‌های باقی‌مانده','Loading Mining…':'در حال آماده‌سازی استخراج…','Mining unavailable':'استخراج در دسترس نیست',
    'Please sign in to your HEWAD COIN account.':'لطفاً وارد حساب HEWAD COIN خود شوید.','Pending':'در انتظار','Approved':'تأیید شده',
    'Rejected':'رد شده','Completed':'تکمیل شده','Processing…':'در حال پردازش…','Search':'جستجو','Filter':'فیلتر','Save':'ذخیره',
    'Cancel':'لغو','Close':'بستن','Back':'بازگشت','Next':'بعدی','Previous':'قبلی','Notifications':'اعلان‌ها',
    'Change language':'تغییر زبان','Light Mode':'حالت روشن','Dark Mode':'حالت تاریک','Home':'خانه','Support':'پشتیبانی',
    'Profile':'پروفایل','Control':'مدیریت','Transactions':'تراکنش‌ها','Referral':'معرفی','Ambassador':'سفیر','Social Media':'شبکه‌های اجتماعی',
    'Gift':'هدیه','Send Hewad':'ارسال هیواد','Deposit':'واریز','Withdraw':'برداشت','Staking':'استیکینگ',
    'Position Management':'مدیریت موقعیت‌ها','Recipient account':'حساب دریافت‌کننده','Recipient Card Number':'شماره کارت دریافت‌کننده','Full Name':'نام کامل',
    'OUTGOING':'ارسالی','INCOME':'درآمد','All Statistics':'همه آمار','Admin List':'فهرست مدیران','Account Status':'وضعیت حساب',
    'KYC REQUIRED':'تأیید KYC لازم است','Not issued':'صادر نشده','OFF':'خاموش','ACTIVE':'فعال','BEP20':'شبکه BEP20',
    'Please enter a valid email address.':'لطفاً نشانی ایمیل معتبر وارد کنید.','Mobile number is valid.':'شماره موبایل معتبر است.',
    'Password must be at least 8 characters.':'رمز عبور باید حداقل ۸ نویسه باشد.','Please try again.':'لطفاً دوباره تلاش کنید.',
    'Deposit could not open. Please refresh and try again.':'صفحه واریز باز نشد. لطفاً صفحه را تازه‌سازی و دوباره تلاش کنید.'
  });
  Object.assign(ar, {
    'AFN WALLET':'محفظة الأفغاني','AFN Wallet':'محفظة الأفغاني','MY AFN BALANCE':'رصيد الأفغاني الخاص بي','AFN BALANCE':'رصيد الأفغاني',
    'Deposit AFN':'إيداع الأفغاني','Withdraw AFN':'سحب الأفغاني','Deposit History':'سجل الإيداع','Withdrawal History':'سجل السحب',
    'All Transactions':'جميع المعاملات','Account Activity':'نشاط الحساب','Available AFN Balance':'رصيد الأفغاني المتاح',
    'Swap':'تحويل','Convert':'تحويل','CURRENCY EXCHANGE':'صرف العملات','MY BALANCES':'أرصدتي','USD BALANCE':'رصيد الدولار',
    'HEWAD COIN BALANCE':'رصيد عملة هیواد','FROM':'من','TO':'إلى','AMOUNT':'المبلغ','MAX':'الحد الأقصى','CONTINUE':'متابعة',
    'CONFIRM CONVERSION':'تأكيد التحويل','CONVERSION SUCCESSFUL':'تم التحويل بنجاح','Your wallet balances have been updated.':'تم تحديث أرصدة محفظتك.',
    'Mining':'التعدين','Tap to Mine HDC':'اضغط لتعدين HDC','Your HDC Wallet Balance':'رصيد محفظة HDC الخاصة بك','Tap to Mine':'اضغط للتعدين',
    'Daily Mining Goal':'هدف التعدين اليومي','Mining Statistics':'إحصائيات التعدين','Total Taps':'إجمالي النقرات','Total Mined':'إجمالي المعدّن',
    'Completed Cycles':'الدورات المكتملة','Remaining Taps':'النقرات المتبقية','Loading Mining…':'جارٍ تجهيز التعدين…','Mining unavailable':'التعدين غير متاح',
    'Please sign in to your HEWAD COIN account.':'يرجى تسجيل الدخول إلى حساب HEWAD COIN.','Pending':'قيد الانتظار','Approved':'تمت الموافقة',
    'Rejected':'مرفوض','Completed':'مكتمل','Processing…':'جارٍ المعالجة…','Search':'بحث','Filter':'تصفية','Save':'حفظ',
    'Cancel':'إلغاء','Close':'إغلاق','Back':'رجوع','Next':'التالي','Previous':'السابق','Notifications':'الإشعارات',
    'Change language':'تغيير اللغة','Light Mode':'الوضع الفاتح','Dark Mode':'الوضع الداكن','Home':'الرئيسية','Support':'الدعم',
    'Profile':'الملف الشخصي','Control':'الإدارة','Transactions':'المعاملات','Referral':'الإحالة','Ambassador':'السفير',
    'Social Media':'وسائل التواصل','Gift':'هدية','Send Hewad':'إرسال هیواد','Deposit':'إيداع','Withdraw':'سحب','Staking':'التخزين',
    'Position Management':'إدارة المراكز','Recipient account':'حساب المستلم','Recipient Card Number':'رقم بطاقة المستلم','Full Name':'الاسم الكامل',
    'OUTGOING':'الصادر','INCOME':'الدخل','All Statistics':'جميع الإحصائيات','Admin List':'قائمة المسؤولين','Account Status':'حالة الحساب',
    'KYC REQUIRED':'التحقق من الهوية مطلوب','Not issued':'لم يصدر','OFF':'إيقاف','ACTIVE':'نشط','BEP20':'شبكة BEP20',
    'Please enter a valid email address.':'يرجى إدخال عنوان بريد إلكتروني صالح.','Mobile number is valid.':'رقم الهاتف صالح.',
    'Password must be at least 8 characters.':'يجب ألا تقل كلمة المرور عن ٨ أحرف.','Please try again.':'يرجى المحاولة مرة أخرى.',
    'Deposit could not open. Please refresh and try again.':'تعذر فتح صفحة الإيداع. يرجى تحديث الصفحة والمحاولة مجدداً.'
  });

  var dictionaries = { ps: ps, fa: fa, ar: ar };
  var originalNodes = new WeakMap();
  var originalAttributes = new WeakMap();
  var applying = false;

  function normalize(value) { return String(value || '').replace(/\s+/g, ' ').trim(); }
  function captureOriginalRoot(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (!originalNodes.has(root)) originalNodes.set(root, root.nodeValue); return; }
    if (root.nodeType !== 1 && root !== document.body) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) if (!originalNodes.has(walker.currentNode)) originalNodes.set(walker.currentNode, walker.currentNode.nodeValue);
    var elements = root.nodeType === 1 ? [root].concat(Array.from(root.querySelectorAll('*'))) : Array.from(root.querySelectorAll('*'));
    elements.forEach(function (el) {
      var store = originalAttributes.get(el) || {};
      ['placeholder','title','aria-label','alt'].forEach(function (attr) {
        if (el.hasAttribute(attr) && !Object.prototype.hasOwnProperty.call(store, attr)) store[attr] = el.getAttribute(attr);
      });
      if (Object.keys(store).length) originalAttributes.set(el, store);
    });
  }

  function translateTextNode(node, language) {
    if (!node || !node.parentElement) return;
    var parent = node.parentElement;
    if (/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|INPUT)$/i.test(parent.tagName)) return;
    if (parent.closest('[contenteditable="true"]')) return;
    if (!originalNodes.has(node)) originalNodes.set(node, node.nodeValue);
    var source = originalNodes.get(node);
    var key = normalize(source);
    if (!key) return;
    if (key !== source.trim()) {
      /* Preserve surrounding whitespace when text nodes contain indentation. */
    }
    var target = language === 'en' ? source : (dictionaries[language] && dictionaries[language][key]);
    if (target && target !== node.nodeValue) {
      if (!originalNodes.has(node)) originalNodes.set(node, source);
      applying = true;
      node.nodeValue = target;
      applying = false;
    } else if (language === 'en' && originalNodes.has(node) && node.nodeValue !== source) {
      applying = true;
      node.nodeValue = source;
      applying = false;
    }
  }
  function translateAttributes(root, language) {
    if (!root || root.nodeType !== 1) return;
    var attrs = ['placeholder', 'title', 'aria-label', 'alt'];
    var nodes = [root].concat(Array.from(root.querySelectorAll('*')));
    nodes.forEach(function (el) {
      attrs.forEach(function (attr) {
        if (!el.hasAttribute(attr)) return;
        var store = originalAttributes.get(el) || {};
        var source = Object.prototype.hasOwnProperty.call(store, attr) ? store[attr] : el.getAttribute(attr);
        var key = normalize(source);
        var target = language === 'en' ? source : (dictionaries[language] && dictionaries[language][key]);
        if (target && target !== el.getAttribute(attr)) {
          if (!originalAttributes.has(el)) originalAttributes.set(el, store);
          store[attr] = source;
          originalAttributes.set(el, store);
          el.setAttribute(attr, target);
        } else if (language === 'en' && Object.prototype.hasOwnProperty.call(store, attr) && el.getAttribute(attr) !== source) {
          el.setAttribute(attr, source);
        }
      });
    });
  }
  function translateRoot(root, language) {
    if (!root) return;
    captureOriginalRoot(root);
    if (root.nodeType === 3) { translateTextNode(root, language); return; }
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) { translateTextNode(node, language); });
    if (root.nodeType === 1) translateAttributes(root, language);
  }
  function applySiteLanguage(language) {
    current = supported.indexOf(language) >= 0 ? language : 'en';
    if (typeof originalApply === 'function') {
      try { originalApply(current); } catch (error) { console.error('Existing language handler:', error); }
    }
    document.documentElement.lang = current;
    document.documentElement.dir = current === 'en' ? 'ltr' : 'rtl';
    if (select && select.value !== current) select.value = current;
    try { localStorage.setItem('hewad-coin-language', current); } catch (_) {}
    translateRoot(document.body, current);
    document.dispatchEvent(new CustomEvent('hewad-language-changed', { detail: { language: current } }));
  }
  window.setHewadLanguage = applySiteLanguage;
  window.applyLanguage = applySiteLanguage;
  if (select) {
    /* Capture the selection before legacy handlers so every selector uses the same full-site language layer. */
    select.addEventListener('change', function (event) {
      /* The legacy inline change handler is invoked manually inside applySiteLanguage.
         Stop its second, competing event pass so it cannot overwrite the full-site translation. */
      event.stopImmediatePropagation();
      applySiteLanguage(event.target.value);
    }, true);
  }

  /* Batch DOM updates and pause observation while translating. This prevents
     repeated full-subtree scans from slowing or freezing dynamic dashboard pages. */
  var pendingTextNodes = new Set();
  var pendingRoots = new Set();
  var pendingAttributes = new Set();
  var flushScheduled = false;
  var observer;
  function flushLanguageMutations() {
    flushScheduled = false;
    if (!pendingTextNodes.size && !pendingRoots.size && !pendingAttributes.size) return;
    var textNodes = Array.from(pendingTextNodes);
    var roots = Array.from(pendingRoots);
    var attributeNodes = Array.from(pendingAttributes);
    pendingTextNodes.clear();
    pendingRoots.clear();
    pendingAttributes.clear();
    observer.disconnect();
    textNodes.forEach(function (node) {
      if (node && node.parentElement) translateTextNode(node, current);
    });
    var topRoots = roots.filter(function (node) {
      return node && node.isConnected && !roots.some(function (other) {
        return other !== node && other.nodeType === 1 && other.contains(node);
      });
    });
    topRoots.forEach(function (node) {
      if (node.nodeType === 1 || node.nodeType === 3) translateRoot(node, current);
    });
    attributeNodes.forEach(function (node) {
      if (node && node.isConnected && node.nodeType === 1) translateAttributes(node, current);
    });
    observer.observe(document.body, { childList: true, characterData: true, characterDataOldValue: true, attributes: true, attributeOldValue: true, attributeFilter: ['placeholder', 'title', 'aria-label', 'alt'], subtree: true });
  }
  observer = new MutationObserver(function (records) {
    records.forEach(function (record) {
      if (record.type === 'characterData') {
        var changedText = record.target;
        var rememberedText = originalNodes.get(changedText);
        if (typeof rememberedText === 'string') {
          var expectedText = current === 'en' ? rememberedText : (dictionaries[current] && dictionaries[current][normalize(rememberedText)]);
          if (expectedText && record.oldValue === expectedText && changedText.nodeValue !== record.oldValue) {
            originalNodes.set(changedText, changedText.nodeValue);
          }
        }
        pendingTextNodes.add(changedText);
      } else if (record.type === 'attributes') {
        var changedElement = record.target;
        var attrName = record.attributeName;
        var attrStore = originalAttributes.get(changedElement) || {};
        var previousAttr = record.oldValue;
        var rememberedAttr = attrStore[attrName];
        if (typeof rememberedAttr === 'string') {
          var expectedAttr = current === 'en' ? rememberedAttr : (dictionaries[current] && dictionaries[current][normalize(rememberedAttr)]);
          if (expectedAttr && previousAttr === expectedAttr && changedElement.getAttribute(attrName) !== previousAttr) {
            attrStore[attrName] = changedElement.getAttribute(attrName);
            originalAttributes.set(changedElement, attrStore);
          }
        }
        pendingAttributes.add(changedElement);
      } else {
        record.addedNodes.forEach(function (node) {
          if (node.nodeType === 1 || node.nodeType === 3) pendingRoots.add(node);
        });
      }
    });
    if (!flushScheduled) {
      flushScheduled = true;
      if (typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(flushLanguageMutations);
      } else {
        window.setTimeout(flushLanguageMutations, 32);
      }
    }
  });
  observer.observe(document.body, { childList: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label', 'alt'], subtree: true });

  var saved = 'en';
  try {
    var stored = localStorage.getItem('hewad-coin-language');
    if (supported.indexOf(stored) >= 0) saved = stored;
  } catch (_) {}
  /* The HTML selector defaults to English on every reload; localStorage is the source of truth. */
  captureOriginalRoot(document.body);
  applySiteLanguage(saved);
})();
