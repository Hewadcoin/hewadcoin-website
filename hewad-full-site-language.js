/* HEWAD COIN — complete-site UI language layer.
   Extends the existing translation handler; preserves all existing feature scripts. */
(function () {
  'use strict';
  if (window.__HEWAD_FULL_SITE_LANGUAGE__) return;
  window.__HEWAD_FULL_SITE_LANGUAGE__ = true;

  var select = document.getElementById('languageSelect');
  var originalApply = window.applyLanguage;
  var supported = ['en', 'ps', 'fa', 'ar', 'ur'];
  var current = supported.indexOf(document.documentElement.lang) >= 0 ? document.documentElement.lang : 'en';

  /* English source phrase -> [Pashto, Dari, Arabic, Urdu]. */
  var ps = {
    'HEWAD COIN':'HEWAD COIN','HEWAD COIN IS YOUR FUTURE':'HEWAD COIN ستاسو راتلونکی دی','CREATE ACCOUNT':'اکونټ جوړ کړئ','LOGIN':'ننوتل','Continue with Google':'له ګوګل سره دوام','GOLD MEMBER CARD':'د سرو زرو غړیتوب کارت','KYC NOT VERIFIED':'KYC نه دی تایید شوی',
    'IDENTIFICATION':'د پېژندنې معلومات','NAME':'نوم','MEMBER NAME':'د غړي نوم','COUNTRY':'هېواد','Afghanistan':'افغانستان','CARD NUMBER':'د کارت شمېره',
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
    'HEWAD COIN IS YOUR FUTURE':'HEWAD COIN آینده شماست','CREATE ACCOUNT':'ایجاد حساب','LOGIN':'ورود','Continue with Google':'ادامه با گوگل','GOLD MEMBER CARD':'کارت عضویت طلایی','KYC NOT VERIFIED':'KYC تأیید نشده','IDENTIFICATION':'مشخصات هویتی','NAME':'نام','MEMBER NAME':'نام عضو','COUNTRY':'کشور','Afghanistan':'افغانستان','CARD NUMBER':'شماره کارت',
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
    'HEWAD COIN IS YOUR FUTURE':'HEWAD COIN هو مستقبلك','CREATE ACCOUNT':'إنشاء حساب','LOGIN':'تسجيل الدخول','Continue with Google':'المتابعة باستخدام Google','GOLD MEMBER CARD':'بطاقة العضوية الذهبية','KYC NOT VERIFIED':'لم يتم التحقق من KYC','IDENTIFICATION':'بيانات التعريف','NAME':'الاسم','MEMBER NAME':'اسم العضو','COUNTRY':'الدولة','Afghanistan':'أفغانستان','CARD NUMBER':'رقم البطاقة',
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
  var ur = {
    'HEWAD COIN IS YOUR FUTURE':'HEWAD COIN آپ کا مستقبل ہے','CREATE ACCOUNT':'اکاؤنٹ بنائیں','LOGIN':'لاگ اِن','Continue with Google':'گوگل کے ساتھ جاری رکھیں','GOLD MEMBER CARD':'گولڈ ممبر کارڈ','KYC NOT VERIFIED':'KYC کی تصدیق نہیں ہوئی','IDENTIFICATION':'شناختی معلومات','NAME':'نام','MEMBER NAME':'ممبر کا نام','COUNTRY':'ملک','Afghanistan':'افغانستان','CARD NUMBER':'کارڈ نمبر',
    'COPY':'کاپی','BALANCE':'بیلنس','CARD CREATED:':'کارڈ بننے کی تاریخ:','ADD CARD':'کارڈ شامل کریں','DASHBOARD MENU':'ڈیش بورڈ مینو',
    'Convert':'تبدیل کریں','Send Hewad':'ہیواڈ بھیجیں','Deposit':'جمع کریں','Staking':'اسٹیکنگ','Withdraw':'نکالیں','Gift':'تحفہ','Mining':'مائننگ',
    'Ambassador':'سفیر','Leaderboard':'نمایاں صارفین','AFN Wallet':'افغانی والیٹ','Withdrawal Stats':'رقم نکالنے کے اعدادوشمار',
    'Wallet':'والیٹ','Transactions':'لین دین','Social Media':'سوشل میڈیا','Referral':'ریفرل','WALLET':'والیٹ',
    'Wallet details and balances will be added in the next development step.':'والیٹ کی تفصیلات اور بیلنس اگلے ترقیاتی مرحلے میں شامل کیے جائیں گے۔',
    'SUPPORT':'مدد','Support options will be added here in the next development step.':'مدد کے اختیارات اگلے مرحلے میں یہاں شامل کیے جائیں گے۔',
    'MY PROFILE':'میری پروفائل','Manage your personal information and account':'اپنی ذاتی معلومات اور اکاؤنٹ کا انتظام کریں','MEMBER PROFILE':'ممبر پروفائل',
    'User Name':'صارف کا نام','＋ Change Photo':'＋ تصویر تبدیل کریں','Remove Photo':'تصویر ہٹائیں','MY BALANCES':'میرے بیلنس',
    'PERSONAL INFORMATION':'ذاتی معلومات','KYC Verification':'KYC تصدیق','Identity verification status':'شناخت کی تصدیق کی حالت',
    'Not Verified':'تصدیق نہیں ہوئی','Invited By':'دعوت دینے والا','Your referral information':'آپ کی ریفرل معلومات','Not Available':'دستیاب نہیں',
    'Link Telegram':'ٹیلیگرام منسلک کریں','Connect your Telegram account':'اپنا ٹیلیگرام اکاؤنٹ منسلک کریں','Not Linked':'منسلک نہیں',
    'Theme':'تھیم','Customize your appearance':'اپنی ظاہری شکل تبدیل کریں','Light Mode':'روشن موڈ','ACCOUNT SETTINGS':'اکاؤنٹ کی ترتیبات',
    'Change Password':'پاس ورڈ تبدیل کریں','Update your account security':'اپنے اکاؤنٹ کی سیکیورٹی اپ ڈیٹ کریں','Change Email':'ای میل تبدیل کریں',
    'Update your email address':'اپنا ای میل پتہ اپ ڈیٹ کریں','Change Phone Number':'فون نمبر تبدیل کریں','Update your contact number':'اپنا رابطہ نمبر اپ ڈیٹ کریں',
    'ABOUT & ACCOUNT':'اکاؤنٹ کے بارے میں','About Us':'ہمارے بارے میں','Learn more about HEWAD COIN':'HEWAD COIN کے بارے میں مزید جانیں',
    'Privacy Policy':'رازداری کی پالیسی','How your information is handled':'آپ کی معلومات کا استعمال کیسے ہوتا ہے','Logout':'لاگ آؤٹ',
    'Sign out of your account':'اپنے اکاؤنٹ سے باہر نکلیں','Delete Account':'اکاؤنٹ حذف کریں','Request permanent account deletion':'اکاؤنٹ مستقل حذف کرنے کی درخواست',
    'HEWAD COIN · DIGITAL FINANCE':'HEWAD COIN · ڈیجیٹل مالیات','Control Panel':'کنٹرول پینل','Manage your platform':'اپنے پلیٹ فارم کا انتظام کریں',
    'User Management':'صارفین کا انتظام','KYC Status':'KYC کی حالت','Notifications':'اطلاعات','More management tools can be added here.':'مزید انتظامی ٹولز یہاں شامل کیے جا سکتے ہیں۔',
    '‹ Control Panel':'‹ کنٹرول پینل','Search and manage platform users.':'پلیٹ فارم کے صارفین تلاش اور منظم کریں۔',
    'Search by':'تلاش کی بنیاد','Referral Code':'ریفرل کوڈ','Card Number':'کارڈ نمبر','Email Address':'ای میل پتہ','Search':'تلاش',
    'All Users':'تمام صارفین','10 users per page':'ہر صفحے پر ۱۰ صارفین','No user records available':'صارفین کا ریکارڈ موجود نہیں',
    'User records will appear here when the secure user database is connected.':'محفوظ ڈیٹا بیس منسلک ہونے پر صارفین کا ریکارڈ یہاں ظاہر ہوگا۔',
    'Previous':'پچھلا','Page 1':'صفحہ ۱','Next':'اگلا','Review and manage all KYC applications by status.':'تمام KYC درخواستوں کو حالت کے مطابق دیکھیں اور منظم کریں۔',
    'KYC Requests':'KYC درخواستیں','KYC Approved':'منظور شدہ KYC','KYC Rejected':'مسترد KYC','‹ KYC Status':'‹ KYC کی حالت',
    'No KYC applications':'کوئی KYC درخواست نہیں','KYC application records will appear here after the secure backend is connected.':'محفوظ بیک اینڈ منسلک ہونے کے بعد KYC درخواستوں کا ریکارڈ یہاں ظاہر ہوگا۔',
    'All platform notifications in one place.':'پلیٹ فارم کی تمام اطلاعات ایک جگہ۔','No notifications yet':'ابھی کوئی اطلاع نہیں',
    'Dashboard':'ڈیش بورڈ','Profile':'پروفائل','Support':'مدد','Control':'کنٹرول',
    'Please log in first.':'پہلے لاگ اِن کریں۔','Loading…':'لوڈ ہو رہا ہے…','Loading wallet information…':'والیٹ کی معلومات لوڈ ہو رہی ہیں…',
    'No transactions yet.':'ابھی کوئی لین دین نہیں۔','No invited members yet.':'ابھی تک کسی کو مدعو نہیں کیا۔',
    'Your referral code':'آپ کا ریفرل کوڈ','Invited members':'مدعو کیے گئے ممبران','Share your personal invitation link.':'اپنا ذاتی دعوتی لنک شیئر کریں۔',
    'Copy invitation link':'دعوتی لنک کاپی کریں','Referral link copied.':'ریفرل لنک کاپی ہوگیا۔',
    'Subject':'موضوع','Message':'پیغام','SEND MESSAGE':'پیغام بھیجیں','MY SUPPORT REQUESTS':'میری مدد کی درخواستیں',
    'What do you need help with?':'آپ کو کس چیز میں مدد چاہیے؟','Describe your issue':'اپنا مسئلہ بیان کریں',
    'No support requests yet.':'ابھی کوئی مدد کی درخواست نہیں۔','Your support request has been sent.':'آپ کی مدد کی درخواست بھیج دی گئی ہے۔',
    'Read':'پڑھ لیا','New':'نیا'
  };

  var dictionaries = { ps: ps, fa: fa, ar: ar, ur: ur };
  var originalNodes = new WeakMap();
  var originalAttributes = new WeakMap();
  var applying = false;

  function normalize(value) { return String(value || '').replace(/\s+/g, ' ').trim(); }
  function translateTextNode(node, language) {
    if (!node || !node.parentElement) return;
    var parent = node.parentElement;
    if (/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|INPUT|OPTION)$/i.test(parent.tagName)) return;
    if (parent.closest('[contenteditable="true"]')) return;
    var source = originalNodes.has(node) ? originalNodes.get(node) : node.nodeValue;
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
  var flushScheduled = false;
  var observer;
  function flushLanguageMutations() {
    flushScheduled = false;
    if (!pendingTextNodes.size && !pendingRoots.size) return;
    var textNodes = Array.from(pendingTextNodes);
    var roots = Array.from(pendingRoots);
    pendingTextNodes.clear();
    pendingRoots.clear();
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
    observer.observe(document.body, { childList: true, characterData: true, subtree: true });
  }
  observer = new MutationObserver(function (records) {
    records.forEach(function (record) {
      if (record.type === 'characterData') {
        pendingTextNodes.add(record.target);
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
  observer.observe(document.body, { childList: true, characterData: true, subtree: true });

  var saved = 'en';
  try {
    var stored = localStorage.getItem('hewad-coin-language');
    if (supported.indexOf(stored) >= 0) saved = stored;
  } catch (_) {}
  if (select && supported.indexOf(select.value) >= 0 && select.value !== 'en') saved = select.value;
  applySiteLanguage(saved);
})();
