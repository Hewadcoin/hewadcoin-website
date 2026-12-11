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
    'Welcome back to your HEWAD COIN account':'بېرته خپل HEWAD COIN حساب ته ښه راغلاست','HEWAD COIN NETWORK':'د HEWAD COIN شبکه','CONTINUE WITH GOOGLE':'له ګوګل سره دوام','Google':'ګوګل',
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
    'Welcome back to your HEWAD COIN account':'به حساب HEWAD COIN خود خوش آمدید','HEWAD COIN NETWORK':'شبکه HEWAD COIN','CONTINUE WITH GOOGLE':'ادامه با گوگل','Google':'گوگل',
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
    'Welcome back to your HEWAD COIN account':'مرحباً بعودتك إلى حساب HEWAD COIN','HEWAD COIN NETWORK':'شبكة HEWAD COIN','CONTINUE WITH GOOGLE':'المتابعة باستخدام جوجل','Google':'جوجل',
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


  /* Extended translations for every public page and dynamically mounted member/admin module. */
  Object.assign(ps, {
    'SECURE MEMBER PLATFORM':'خوندي غړیتوب پلېټفارم','First Name':'نوم','Last Name':'تخلص','Mobile Number':'د موبایل شمېره',
    'Password':'پاسورډ','Confirm Password':'پاسورډ تایید کړئ','CONTINUE':'دوام','Back to Home':'کورپاڼې ته ستنېدل',
    'Forgot Password?':'پاسورډ مو هېر شوی؟',"Don't have an account?":'حساب نه لرئ؟','Create Account':'حساب جوړ کړئ',
    'RESET YOUR PASSWORD':'خپل پاسورډ بیا تنظیم کړئ','Enter the email address linked to your account. We will send a recovery code by email.':'هغه ایمیل ادرس ولیکئ چې له حساب سره مو تړلی دی. د بیا تنظیم کوډ به ایمیل درولېږو.',
    'SEND 6-DIGIT CODE':'۶ عددي کوډ ولېږئ','6-Digit Verification Code':'۶ عددي د تایید کوډ','VERIFY CODE':'کوډ تایید کړئ',
    'Resend code':'کوډ بیا ولېږئ','Change email':'ایمیل بدل کړئ','New Password':'نوی پاسورډ','SAVE NEW PASSWORD':'نوی پاسورډ ثبت کړئ',
    'Your password has been updated. You can now log in.':'ستاسو پاسورډ تازه شو. اوس حساب ته ننوتلای شئ.','Back to Login':'ننوتلو ته بېرته ستنېدل',
    'ADMIN CONTROL':'د اډمین کنټرول','All administration tools, systems and processes':'د ادارې ټولې وسیلې، سیستمونه او کړنلارې',
    'CONVERT':'تبادله','SEND':'لېږل','STATS':'احصائیې','SOCIAL':'ټولنیزې رسنۍ','Website and Telegram support':'د وېبپاڼې او ټیلیګرام ملاتړ',
    'Choose one of the four official ways to contact HEWAD COIN support.':'له HEWAD COIN ملاتړ سره د اړیکې لپاره له څلورو رسمي لارو یوه وټاکئ.',
    'Telegram Support':'د ټیلیګرام ملاتړ','Contact the official HEWAD COIN Telegram support.':'د HEWAD COIN له رسمي ټیلیګرام ملاتړ سره اړیکه ونیسئ.',
    'Email Support':'د ایمیل ملاتړ','Send a message to our official support email.':'زموږ رسمي ملاتړ ایمیل ته پیغام ولېږئ.',
    'AI Support':'د مصنوعي ځیرکتیا ملاتړ','Get quick answers from the HEWAD COIN AI assistant.':'د HEWAD COIN له ځیرک مرستیال څخه ژر ځوابونه ترلاسه کړئ.',
    'Website Support':'د وېبپاڼې ملاتړ','Chat directly with the HEWAD COIN support team.':'د HEWAD COIN د ملاتړ له ډلې سره مستقیمې خبرې وکړئ.',
    'Back to Support':'ملاتړ ته بېرته ستنېدل','● Secure chat':'● خوندي خبرې اترې',
    'This conversation is closed. Start a new conversation to contact support.':'دا خبرې اترې تړل شوې دي. له ملاتړ سره د اړیکې لپاره نوې خبرې پیل کړئ.',
    'Photo ≤ 5 MB · Voice ≤ 15 MB':'انځور تر ۵ MB · غږ تر ۱۵ MB',
    'MY WALLET':'زما والټ','HEWAD COIN BALANCES':'د HEWAD COIN بیلانسونه','US Dollar':'امریکایي ډالر','Afghan Afghani':'افغانۍ',
    'WALLET SERVICES':'د والټ خدمتونه','DEPOSIT HDC':'HDC زېرمه کول','Card Number or Email Address':'د کارت شمېره یا ایمیل ادرس',
    'DEPOSIT AFN':'افغانۍ زېرمه کول','HesabPay · Afghan Afghani':'حساب‌پې · افغانۍ','DEPOSIT USDT':'USDT زېرمه کول',
    'BEP20 · BSC Network':'BEP20 · BSC شبکه','TRANSACTIONS':'راکړې ورکړې','AFN · HDC · USDT deposit history':'د AFN، HDC او USDT زېرمو تاریخچه',
    'RECEIVE HDC':'HDC ترلاسه کول','Share either your HEWAD COIN Card Number or verified Email Address with the sender. They can send HDC to you using the existing Send Hewad service.':'لېږونکي ته د خپل HEWAD COIN کارت شمېره یا تایید شوی ایمیل ادرس ورکړئ. هغه کولای شي د Send Hewad له موجود خدمت څخه تاسو ته HDC ولېږي.',
    'CARD NUMBER':'د کارت شمېره','EMAIL ADDRESS':'ایمیل ادرس','RECEIVE DETAILS':'د ترلاسه کولو جزئیات',
    'When another eligible member completes an HDC transfer to your Card Number or Email Address, the received HDC is credited to your wallet automatically. The existing 1% transfer fee and account-verification rules remain unchanged.':'کله چې بل وړ غړی ستاسو کارت شمېرې یا ایمیل ته HDC ولېږي، ترلاسه شوي HDC په اتومات ډول ستاسو والټ ته جمع کېږي. د لېږد موجود ۱٪ فیس او د حساب د تایید اصول نه بدلېږي.',
    'TRANSACTION HISTORY':'د راکړې ورکړې تاریخچه','Complete HEWAD COIN activity — deposits, conversions, transfers, mining, staking, fees and withdrawals.':'د HEWAD COIN بشپړ فعالیت — زېرمې، تبادلې، لېږدونه، ماینینګ، سټېکینګ، فیسونه او ایستل.',
    'ALL RECORDS':'ټول ریکارډونه','INCOMING':'راتلونکي','OUTGOING':'لېږل شوي','INCOME':'عاید','REFRESH':'تازه کول','Loading your activity…':'ستاسو فعالیت لوډ کېږي…',
    'CONVERT MY BALANCES':'زما بیلانسونه تبادله کړئ','MY BALANCES':'زما بیلانسونه','USD BALANCE':'د ډالرو بیلانس',
    'HEWAD COIN BALANCE':'د HEWAD COIN بیلانس','AFN BALANCE':'د افغانیو بیلانس','CURRENCY EXCHANGE':'د اسعارو تبادله',
    'Select currencies and enter an amount':'اسعار وټاکئ او اندازه ولیکئ','LIVE':'ژوندی','FROM':'څخه','SELECT CURRENCY':'اسعار وټاکئ',
    'TO':'ته','AMOUNT':'اندازه','MAX':'ټوله اندازه','One Coin Rate':'د یوه کوین نرخ','Total Amount':'ټوله اندازه',
    'Fee':'فیس','NET TRANSFER':'خالص لېږد','CONTINUE':'دوام','Exchange rates and fees are configured by HEWAD COIN.':'د تبادلې نرخونه او فیسونه د HEWAD COIN له خوا تنظیمېږي.',
    'CONFIRM CONVERSION':'د تبادلې تایید','Review the conversion details.':'د تبادلې جزئیات بیا وګورئ.','RATE':'نرخ','FEE':'فیس',
    'NET AMOUNT':'خالصه اندازه','CONFIRM':'تایید','CONVERSION SUCCESSFUL':'تبادله بریالۍ شوه',
    'Your wallet balances have been updated.':'ستاسو د والټ بیلانسونه تازه شول.','DONE':'بشپړ شو','BACK':'بېرته',
    'Code expires in 05:00':'کوډ په ۰۵:۰۰ دقیقو کې پای ته رسېږي','6-digit code':'۶ عددي کوډ','VERIFY EMAIL':'ایمیل تایید کړئ',
    'Resend Code in 60s':'کوډ په ۶۰ ثانیو کې بیا ولېږئ','Enter New Password':'نوی پاسورډ ولیکئ',
    'Confirm New Password':'نوی پاسورډ تایید کړئ','CONTINUE':'دوام','CONFIRM & UPDATE PASSWORD':'پاسورډ تایید او تازه کړئ',
    'Your account password has been changed successfully. You can now continue using your HEWAD COIN account.':'ستاسو د حساب پاسورډ په بریالیتوب بدل شو. اوس د HEWAD COIN حساب کارولو ته دوام ورکولای شئ.',
    'BACK TO YOUR ACCOUNT':'خپل حساب ته بېرته ستنېدل','Account Security':'د حساب امنیت','Change Email':'ایمیل بدلول',
    'Change Phone Number':'د موبایل شمېره بدلول','Connect your Telegram account':'خپل ټیلیګرام حساب ونښلوئ',
    'Choose your display theme':'د خپلې پاڼې بڼه وټاکئ','System':'د وسیلې له تنظیم سره سم','Follow your device appearance':'د خپل وسیلې بڼه تعقیب کړئ',
    'Dark':'تیاره','Dark interface':'تیاره بڼه','White / Light':'سپینه / روښانه','Light interface':'روښانه بڼه',
    'Your Referral Details':'ستاسو د ریفرل جزئیات','Inviter / Leader':'بلونکی / مشر','Total Invited Users':'ټول بلل شوي کاروونکي',
    'Active Referrals':'فعال ریفرلونه','Coins Received':'ترلاسه شوي کوینونه','Pending Coins':'د انتظار کوینونه',
    'Your Invited Members':'ستاسو بلل شوي غړي','Member':'غړی','Level':'کچه','Stake':'سټېک','Unable to load referrals':'ریفرلونه نه شي لوډ کېدای',
    'Identity Verification':'د هویت تایید','Feature Access':'د ځانګړنو لاسرسی','Available':'شتون لري','KYC required':'KYC اړین دی',
    'Unable to load KYC':'د KYC معلومات نه شي لوډ کېدای','No matching KYC applications':'د KYC ورته غوښتنلیک ونه موندل شو',
    'No KYC applications have been submitted yet':'تر اوسه د KYC غوښتنلیک نه دی سپارل شوی',
    'Try another value or choose a different search field.':'بل ارزښت وازمویئ یا د لټون بله برخه وټاکئ.',
    'New KYC submissions will appear here automatically.':'د KYC نوې غوښتنې به دلته په اتومات ډول ښکاره شي.',
    'Loading KYC applications…':'د KYC غوښتنلیکونه لوډ کېږي…','Searching KYC applications...':'د KYC غوښتنلیکونه لټول کېږي...',
    'KYC Applicant':'د KYC غوښتونکی','Passport page':'د پاسپورټ پاڼه','Selfie':'سلفي','Tazkira front':'د تذکرې مخ','Tazkira back':'د تذکرې شا',
    'Write the rejection reason. This message will be sent to the member:':'د رد دلیل ولیکئ. دا پیغام به غړي ته ولېږل شي:',
    'A rejection reason is required.':'د رد دلیل اړین دی.','KYC approved. The member card is now activated.':'KYC تایید شو. د غړي کارت اوس فعال دی.',
    'KYC rejected. The reason was sent to the member.':'KYC رد شو. دلیل غړي ته ولېږل شو.','The review could not be confirmed.':'بیاکتنه تایید نه شوه.',
    'Position Management':'د سټېکینګ موقعیتونو مدیریت','Clear, secure administration of member staking positions, unlock requests and financial records.':'د غړو د سټېکینګ موقعیتونو، د خلاصولو غوښتنو او مالي ریکارډونو روښانه او خوندي اداره.',
    'All Position Management':'د ټولو موقعیتونو مدیریت','Search members, view profiles and manage every member position.':'غړي ولټوئ، پروفایلونه وګورئ او د هر غړي موقعیت اداره کړئ.',
    'Minimum stake (HDC)':'لږ تر لږه سټېک (HDC)','Original staked amount':'اصلي سټېک شوې اندازه','Position start':'د موقعیت پیل',
    'Maturity / expiry':'د بشپړېدو / پای نېټه','Unlock request':'د خلاصولو غوښتنه','Total profit':'ټوله ګټه','Total loss':'ټول تاوان',
    'HDC returned':'بېرته ورکړل شوي HDC','Returned at':'د بېرته ورکولو نېټه','POSITIONS':'موقعیتونه','ORIGINAL PRINCIPAL':'اصلي پانګه',
    'TOTAL PROFIT':'ټوله ګټه','TOTAL LOSS':'ټول تاوان','POSITION WORKFLOW':'د موقعیت کاري بهیر','SEARCH FIELD':'د لټون برخه',
    'SEARCH':'لټون','GLOBAL MEMBER LOOKUP':'د غړو عمومي لټون','Search by card number, member ID, Tazkira, country, email or name. Open the member profile or all staking positions.':'د کارت شمېرې، د غړي پېژندشمېرې، تذکرې، هېواد، ایمیل یا نوم له مخې لټون وکړئ. د غړي پروفایل یا ټول سټېکینګ موقعیتونه پرانیزئ.',
    'SEARCH BY':'لټون د','SEARCH VALUE':'د لټون ارزښت','SEARCH RESULTS':'د لټون پایلې','Country not provided':'هېواد نه دی ورکړل شوی',
    'Mobile not provided':'د موبایل شمېره نه ده ورکړل شوې','MEMBER ACCOUNT':'د غړي حساب','Member Profile':'د غړي پروفایل',
    'Verified profile, identity, account and wallet information.':'د تایید شوي پروفایل، هویت، حساب او والټ معلومات.',
    'Personal Information':'شخصي معلومات','Wallet Summary':'د والټ لنډیز','HDC Staking Position':'د HDC سټېکینګ موقعیت',
    'MEMBER STAKING RECORDS':'د غړي سټېکینګ ریکارډونه','All Member Positions':'د غړي ټول موقعیتونه',
    'INDIVIDUAL POSITION RECORD':'د یوه موقعیت ریکارډ','Position Details':'د موقعیت جزئیات',
    'Complete user, position, financial and administrative history from the existing database.':'د موجود ډیټابېس څخه د کارونکي، موقعیت، مالي او اداري تاریخچه.',
    'Member Information':'د غړي معلومات','Position Information':'د موقعیت معلومات','Administrative Actions':'اداري کړنې',
    'Returned Wallet Transaction':'والټ ته د بېرته ورکړې راکړه ورکړه','AUDITED FINANCIAL EDIT':'تفتیش شوی مالي بدلون',
    'Edit Position':'موقعیت سمول','Change the original staked principal. The matching wallet balance and staked total are adjusted in the same secure database transaction.':'اصلي سټېک شوې پانګه بدله کړئ. د والټ اړوند بیلانس او ټول سټېک شوی مقدار په هماغه خوندي ډیټابېس معامله کې تنظیمېږي.',
    'NEW ORIGINAL PRINCIPAL (HDC)':'نوې اصلي پانګه (HDC)','ADMINISTRATOR NOTE (REQUIRED)':'د مدیر یادښت (اړین)',
    'FINAL ADMINISTRATOR REVIEW':'د مدیر وروستۍ بیاکتنه','Confirm HDC Return':'د HDC بېرته ورکول تایید کړئ',
    'Verify the member and original principal before approving this unlock request.':'د خلاصولو غوښتنې تر تایید مخکې د غړي او اصلي پانګې معلومات تایید کړئ.',
    'Pending, blocked, unlocked and reset staking positions':'په انتظار، بند، خلاص او بیا تنظیم شوي سټېکینګ موقعیتونه',
    'Accounts with a verified permanent-deletion request. The 24-hour waiting period is shown for each request.':'هغه حسابونه چې د تلپاتې ړنګولو تایید شوې غوښتنه لري. د هرې غوښتنې لپاره د ۲۴ ساعتونو انتظار ښودل کېږي.',
    'Search Type':'د لټون ډول','Search Information':'د لټون معلومات','User Information':'د کارونکي معلومات',
    'Full Name':'بشپړ نوم','Tazkira Number':'د تذکرې شمېره','KYC Status':'د KYC حالت','Account Status':'د حساب حالت',
    'Request Reference':'د غوښتنې مرجع','Requested At':'د غوښتنې وخت','Scheduled Deletion':'د ړنګولو ټاکل شوې نېټه',
    'Time Until Due':'تر ټاکلي وخت پاتې موده','Ready for processing':'د پروسس لپاره چمتو','Deletion Reference ID':'د ړنګولو مرجع ID',
    'Deletion Date':'د ړنګولو نېټه','Today':'نن','This Week':'دا اوونۍ','This Month':'دا میاشت','This Year':'دا کال',
    'All Accounts':'ټول حسابونه','Total Leaders':'ټول مشران','Referral Members':'د ریفرل غړي','Commission Summary':'د کمېشن لنډیز',
    'Scheduled Commission':'ټاکل شوی کمېشن','Commission Paid Today':'نن ورکړل شوی کمېشن','Paid This Year':'سږ کال ورکړل شوی',
    'Date':'نېټه','Leader':'مشر','Invited Member':'بلل شوی غړی','Position ID':'د موقعیت پېژندشمېره','Amount':'اندازه',
    'Referral Center':'د ریفرل مرکز','Invite friends and track your referral network.':'ملګري راوبلئ او خپله ریفرل شبکه وڅارئ.',
    'Invite friends, grow your network and follow your HDC rewards.':'ملګري راوبلئ، خپله شبکه پراخه کړئ او د HDC انعامونه تعقیب کړئ.',
    'Total Referrals':'ټول ریفرلونه','Commission Paid':'ورکړل شوی کمېشن','Pending Commission':'د انتظار کمېشن',
    'YOUR INVITATION LINK':'ستاسو د بلنې لینک','Share your personal link':'خپل ځانګړی لینک شریک کړئ',
    'Invite new members using your unique referral link.':'د خپل ځانګړي ریفرل لینک له لارې نوي غړي راوبلئ.',
    'Your Referral Code:':'ستاسو د ریفرل کوډ:','Copy Link':'لینک کاپي کړئ','COMMISSION LEVELS':'د کمېشن کچې',
    'No commission levels configured.':'د کمېشن کچې نه دي تنظیم شوې.','YOUR INVITED MEMBERS':'ستاسو بلل شوي غړي',
    'Referral Network':'د ریفرل شبکه','Active Positions':'فعال موقعیتونه','Staked HDC':'سټېک شوي HDC',
    'No invited members yet.':'تر اوسه مو غړي نه دي بللي.','REWARD ACTIVITY':'د انعامونو فعالیت',
    'Commission History':'د کمېشن تاریخچه','No commission payments yet.':'تر اوسه کمېشن نه دی ورکړل شوی.',
    'REFERRAL CENTER':'د ریفرل مرکز','Your personal invitation dashboard.':'ستاسو د شخصي بلنې ډشبورډ.',
    'Unable to load referral information:':'د ریفرل معلومات نه شي لوډ کېدای:','REFERRAL MANAGEMENT':'د ریفرل مدیریت',
    'All Referral Tools':'د ریفرل ټولې وسیلې','Find a Referral Leader':'د ریفرل مشر ولټوئ',
    'Select Search Type':'د لټون ډول وټاکئ','Enter Search Information':'د لټون معلومات ولیکئ',
    'Enter the selected name, ID or number':'ټاکل شوی نوم، ID یا شمېره ولیکئ','SEARCH':'لټون',
    'Referral Leader Results':'د ریفرل مشر د لټون پایلې','Leader ID / Tazkira':'د مشر ID / تذکره',
    'Referral Code':'د ریفرل کوډ','Total Referrals':'ټول ریفرلونه','Active Referrals':'فعال ریفرلونه',
    'Paid HDC':'ورکړل شوي HDC','Pending HDC':'د انتظار HDC','Status':'حالت','Details':'جزئیات',
    'No referral leaders found. Try another search value.':'د ریفرل مشر ونه موندل شو. د لټون بل ارزښت وازمویئ.',
    'View Details':'جزئیات وګورئ','View History':'تاریخچه وګورئ','Unblock':'بندیز لرې کړئ',
    'No blocked leaders.':'بند شوي مشران نشته.','No commission payments recorded for this leader.':'د دې مشر لپاره د کمېشن ورکړې نه دي ثبت شوې.',
    'Send Message to Leader':'مشر ته پیغام ولېږئ','Send Message':'پیغام ولېږئ','Message title':'د پیغام سرلیک',
    'Write your message':'خپل پیغام ولیکئ','Direct Referrals':'مستقیم ریفرلونه','Inactive Referrals':'غیرفعال ریفرلونه',
    'Team Staked HDC':'د ډلې سټېک شوي HDC','Net Profit / Loss':'خالصه ګټه / تاوان','Paid Commission':'ورکړل شوی کمېشن',
    'Referral Members by Level':'د کچې له مخې د ریفرل غړي','Commission by Level':'د کچې له مخې کمېشن',
    'Complete Referral Network':'بشپړه ریفرل شبکه','No referral members found.':'د ریفرل غړي ونه موندل شول.',
    'Profile Information':'د پروفایل معلومات','Referral Information':'د ریفرل معلومات',
    'Edit each level percentage and switch it ON or OFF. Rate changes apply to new staking positions; existing positions keep their saved rate.':'د هرې کچې سلنه بدله او ON یا OFF یې کړئ. د نرخ بدلونونه پر نویو سټېکینګ موقعیتونو پلي کېږي؛ پخواني موقعیتونه خپل ثبت شوی نرخ ساتي.',
    'Default rates: Level 1 = 5%, Level 2 = 4%, Level 3 = 3%, Level 4 = 2%, Level 5 = 1%.':'اصلي نرخونه: کچه ۱ = ۵٪، کچه ۲ = ۴٪، کچه ۳ = ۳٪، کچه ۴ = ۲٪، کچه ۵ = ۱٪.',
    'Percent':'سلنه','Action':'کړنه','Add Level':'کچه زیاته کړئ','Level number':'د کچې شمېره','Commission %':'د کمېشن سلنه',
    'Program Status':'د پروګرام حالت','Referral System ON':'د ریفرل سیستم فعال','OFF pauses new referral commission schedules and payouts. Existing member and payment history is preserved.':'OFF د نوي ریفرل کمېشن مهالویشونه او ورکړې دروي. د غړو او تادیاتو پخوانۍ تاریخچه ساتل کېږي.',
    'Current Configuration':'اوسنی تنظیم','Configured Commission Levels':'تنظیم شوې د کمېشن کچې','Highest Level Number':'د لوړې کچې شمېره',
    'Distribution Mode':'د وېش ډول','Distribution Days':'د وېش ورځې','Commission Asset HDC':'د کمېشن شتمني HDC',
    'Save Program Status':'د پروګرام حالت ثبت کړئ','Existing Commission Levels':'د کمېشن موجودې کچې',
    'Each level has its own editable commission percentage and ON/OFF switch. Changes are saved for that level only.':'هره کچه خپله د بدلېدو وړ کمېشن سلنه او ON/OFF سویچ لري. بدلونونه یوازې د هماغې کچې لپاره ثبتېږي.',
    'Daily Distribution':'ورځنی وېش','This existing distribution setting is retained. It does not change the 360-day staking rule.':'د وېش دا موجود تنظیم ساتل کېږي. دا د ۳۶۰ ورځو سټېکینګ اصول نه بدلوي.',
    'Distribution Days (1–360)':'د وېش ورځې (۱–۳۶۰)','New settings apply to newly created referral commission schedules. Existing schedules retain their saved configuration.':'نوي تنظیمات یوازې پر نویو ریفرل کمېشن مهالویشونو پلي کېږي. پخواني مهالویشونه خپل ثبت شوي تنظیمات ساتي.',
    'Save Distribution Settings':'د وېش تنظیمات ثبت کړئ','All Time':'ټول وخت','Last 7 Days':'وروستۍ ۷ ورځې','Refresh':'تازه کول',
    'Member Email':'د غړي ایمیل','Invited By':'بلونکی','Network Level':'د شبکې کچه','Direct Invites':'مستقیمې بلنې',
    'Total Network':'ټوله شبکه','Account Status':'د حساب حالت','Joined':'یوځای شوی','No referral-enabled accounts found.':'د ریفرل فعال حسابونه ونه موندل شول.',
    'Referral Management':'د ریفرل مدیریت','Leaders, levels, commissions and statistics':'مشران، کچې، کمېشنونه او احصائیې',
    'Please enter a valid email address.':'مهرباني وکړئ سم ایمیل ادرس ولیکئ.','Please try again.':'مهرباني وکړئ بیا هڅه وکړئ.',
    'Loading…':'لوډ کېږي…','Search':'لټون','Filter':'چاڼ','Save':'ثبت','Cancel':'لغوه','Close':'بندول',
    'Back':'بېرته','Next':'بل','Previous':'مخکینی','All':'ټول','No records found.':'هیڅ ریکارډ ونه موندل شو.',
    'No results found.':'هیڅ پایله ونه موندل شوه.','Try again':'بیا هڅه وکړئ','Please wait…':'مهرباني وکړئ انتظار وکړئ…'
  });

  Object.assign(fa, {
    'SECURE MEMBER PLATFORM':'پلتفرم امن اعضا','First Name':'نام','Last Name':'تخلص','Mobile Number':'شماره موبایل',
    'Password':'رمز عبور','Confirm Password':'تأیید رمز عبور','CONTINUE':'ادامه','Back to Home':'بازگشت به خانه',
    'Forgot Password?':'رمز عبور را فراموش کرده‌اید؟',"Don't have an account?":'حساب ندارید؟','Create Account':'ایجاد حساب',
    'RESET YOUR PASSWORD':'بازیابی رمز عبور','Enter the email address linked to your account. We will send a recovery code by email.':'نشانی ایمیل متصل به حساب خود را وارد کنید. کد بازیابی را از طریق ایمیل می‌فرستیم.',
    'SEND 6-DIGIT CODE':'ارسال کد ۶ رقمی','6-Digit Verification Code':'کد تأیید ۶ رقمی','VERIFY CODE':'تأیید کد',
    'Resend code':'ارسال دوباره کد','Change email':'تغییر ایمیل','New Password':'رمز عبور جدید','SAVE NEW PASSWORD':'ذخیره رمز عبور جدید',
    'Your password has been updated. You can now log in.':'رمز عبور شما به‌روزرسانی شد. اکنون می‌توانید وارد شوید.','Back to Login':'بازگشت به ورود',
    'ADMIN CONTROL':'مدیریت مدیر','All administration tools, systems and processes':'همه ابزارها، سیستم‌ها و فرایندهای مدیریتی',
    'CONVERT':'تبدیل','SEND':'ارسال','STATS':'آمار','SOCIAL':'شبکه‌های اجتماعی','Website and Telegram support':'پشتیبانی وب‌سایت و تلگرام',
    'Choose one of the four official ways to contact HEWAD COIN support.':'برای تماس با پشتیبانی HEWAD COIN یکی از چهار روش رسمی را انتخاب کنید.',
    'Telegram Support':'پشتیبانی تلگرام','Contact the official HEWAD COIN Telegram support.':'با پشتیبانی رسمی تلگرام HEWAD COIN تماس بگیرید.',
    'Email Support':'پشتیبانی ایمیل','Send a message to our official support email.':'به ایمیل رسمی پشتیبانی ما پیام بفرستید.',
    'AI Support':'پشتیبانی هوش مصنوعی','Get quick answers from the HEWAD COIN AI assistant.':'از دستیار هوشمند HEWAD COIN پاسخ سریع دریافت کنید.',
    'Website Support':'پشتیبانی وب‌سایت','Chat directly with the HEWAD COIN support team.':'مستقیماً با تیم پشتیبانی HEWAD COIN گفتگو کنید.',
    'Back to Support':'بازگشت به پشتیبانی','● Secure chat':'● گفتگوی امن',
    'This conversation is closed. Start a new conversation to contact support.':'این گفتگو بسته شده است. برای تماس با پشتیبانی گفتگوی جدیدی آغاز کنید.',
    'Photo ≤ 5 MB · Voice ≤ 15 MB':'عکس ≤ ۵ مگابایت · صدا ≤ ۱۵ مگابایت',
    'MY WALLET':'کیف پول من','HEWAD COIN BALANCES':'موجودی‌های HEWAD COIN','US Dollar':'دالر آمریکایی','Afghan Afghani':'افغانی',
    'WALLET SERVICES':'خدمات کیف پول','DEPOSIT HDC':'واریز HDC','Card Number or Email Address':'شماره کارت یا نشانی ایمیل',
    'DEPOSIT AFN':'واریز افغانی','HesabPay · Afghan Afghani':'حساب‌پی · افغانی','DEPOSIT USDT':'واریز USDT',
    'BEP20 · BSC Network':'شبکه BEP20 · BSC','TRANSACTIONS':'تراکنش‌ها','AFN · HDC · USDT deposit history':'تاریخچه واریزهای AFN، HDC و USDT',
    'RECEIVE HDC':'دریافت HDC','Share either your HEWAD COIN Card Number or verified Email Address with the sender. They can send HDC to you using the existing Send Hewad service.':'شماره کارت HEWAD COIN یا نشانی ایمیل تأییدشده خود را به فرستنده بدهید. او می‌تواند از خدمات موجود Send Hewad برای شما HDC بفرستد.',
    'CARD NUMBER':'شماره کارت','EMAIL ADDRESS':'نشانی ایمیل','RECEIVE DETAILS':'جزئیات دریافت',
    'When another eligible member completes an HDC transfer to your Card Number or Email Address, the received HDC is credited to your wallet automatically. The existing 1% transfer fee and account-verification rules remain unchanged.':'هنگامی که عضو واجد شرایط دیگری به شماره کارت یا ایمیل شما HDC انتقال دهد، مبلغ دریافتی به‌صورت خودکار به کیف پول شما افزوده می‌شود. کارمزد انتقال ۱٪ و قوانین تأیید حساب بدون تغییر باقی می‌مانند.',
    'TRANSACTION HISTORY':'تاریخچه تراکنش‌ها','Complete HEWAD COIN activity — deposits, conversions, transfers, mining, staking, fees and withdrawals.':'تمام فعالیت‌های HEWAD COIN — واریزها، تبدیل‌ها، انتقال‌ها، استخراج، استیکینگ، کارمزدها و برداشت‌ها.',
    'ALL RECORDS':'همه سوابق','INCOMING':'ورودی','OUTGOING':'خروجی','INCOME':'درآمد','REFRESH':'تازه‌سازی','Loading your activity…':'فعالیت‌های شما در حال بارگذاری است…',
    'CONVERT MY BALANCES':'تبدیل موجودی‌های من','MY BALANCES':'موجودی‌های من','USD BALANCE':'موجودی دالر',
    'HEWAD COIN BALANCE':'موجودی HEWAD COIN','AFN BALANCE':'موجودی افغانی','CURRENCY EXCHANGE':'تبدیل ارز',
    'Select currencies and enter an amount':'ارزها را انتخاب و مقدار را وارد کنید','LIVE':'زنده','FROM':'از','SELECT CURRENCY':'انتخاب ارز',
    'TO':'به','AMOUNT':'مقدار','MAX':'حداکثر','One Coin Rate':'نرخ یک کوین','Total Amount':'مجموع مقدار',
    'Fee':'کارمزد','NET TRANSFER':'انتقال خالص','CONTINUE':'ادامه','Exchange rates and fees are configured by HEWAD COIN.':'نرخ تبدیل و کارمزدها توسط HEWAD COIN تنظیم می‌شوند.',
    'CONFIRM CONVERSION':'تأیید تبدیل','Review the conversion details.':'جزئیات تبدیل را بررسی کنید.','RATE':'نرخ','FEE':'کارمزد',
    'NET AMOUNT':'مقدار خالص','CONFIRM':'تأیید','CONVERSION SUCCESSFUL':'تبدیل با موفقیت انجام شد',
    'Your wallet balances have been updated.':'موجودی کیف پول شما به‌روزرسانی شد.','DONE':'انجام شد','BACK':'بازگشت',
    'Code expires in 05:00':'کد تا ۰۵:۰۰ منقضی می‌شود','6-digit code':'کد ۶ رقمی','VERIFY EMAIL':'تأیید ایمیل',
    'Resend Code in 60s':'ارسال دوباره کد پس از ۶۰ ثانیه','Enter New Password':'رمز عبور جدید را وارد کنید',
    'Confirm New Password':'رمز عبور جدید را تأیید کنید','CONFIRM & UPDATE PASSWORD':'تأیید و به‌روزرسانی رمز عبور',
    'Your account password has been changed successfully. You can now continue using your HEWAD COIN account.':'رمز عبور حساب شما با موفقیت تغییر کرد. اکنون می‌توانید به استفاده از حساب HEWAD COIN ادامه دهید.',
    'BACK TO YOUR ACCOUNT':'بازگشت به حساب شما','Account Security':'امنیت حساب','Change Email':'تغییر ایمیل',
    'Change Phone Number':'تغییر شماره تلفن','Connect your Telegram account':'حساب تلگرام خود را متصل کنید',
    'Choose your display theme':'پوسته نمایشی خود را انتخاب کنید','System':'سیستم','Follow your device appearance':'از ظاهر دستگاه شما پیروی کند',
    'Dark':'تاریک','Dark interface':'رابط تاریک','White / Light':'سفید / روشن','Light interface':'رابط روشن',
    'Your Referral Details':'جزئیات معرفی شما','Inviter / Leader':'دعوت‌کننده / سرگروه','Total Invited Users':'مجموع کاربران دعوت‌شده',
    'Active Referrals':'معرفی‌های فعال','Coins Received':'کوین‌های دریافت‌شده','Pending Coins':'کوین‌های در انتظار',
    'Your Invited Members':'اعضای دعوت‌شده شما','Member':'عضو','Level':'سطح','Stake':'استیک','Unable to load referrals':'بارگذاری معرفی‌ها ممکن نیست',
    'Identity Verification':'تأیید هویت','Feature Access':'دسترسی به امکانات','Available':'در دسترس','KYC required':'تأیید KYC لازم است',
    'Unable to load KYC':'بارگذاری KYC ممکن نیست','No matching KYC applications':'درخواست KYC مطابق یافت نشد',
    'No KYC applications have been submitted yet':'هنوز هیچ درخواست KYC ارسال نشده است',
    'Try another value or choose a different search field.':'مقدار دیگری را امتحان کنید یا فیلد جستجوی دیگری انتخاب کنید.',
    'New KYC submissions will appear here automatically.':'درخواست‌های جدید KYC به‌صورت خودکار در اینجا نمایش داده می‌شوند.',
    'Loading KYC applications…':'درخواست‌های KYC در حال بارگذاری است…','Searching KYC applications...':'در حال جستجوی درخواست‌های KYC...',
    'KYC Applicant':'متقاضی KYC','Passport page':'صفحه پاسپورت','Selfie':'عکس سلفی','Tazkira front':'روی تذکره','Tazkira back':'پشت تذکره',
    'Write the rejection reason. This message will be sent to the member:':'دلیل رد را بنویسید. این پیام برای عضو ارسال خواهد شد:',
    'A rejection reason is required.':'نوشتن دلیل رد الزامی است.','KYC approved. The member card is now activated.':'KYC تأیید شد. کارت عضو اکنون فعال است.',
    'KYC rejected. The reason was sent to the member.':'KYC رد شد. دلیل برای عضو ارسال شد.','The review could not be confirmed.':'بررسی تأیید نشد.',
    'Position Management':'مدیریت موقعیت‌های استیکینگ','Clear, secure administration of member staking positions, unlock requests and financial records.':'مدیریت روشن و امن موقعیت‌های استیکینگ اعضا، درخواست‌های آزادسازی و سوابق مالی.',
    'All Position Management':'مدیریت همه موقعیت‌ها','Search members, view profiles and manage every member position.':'اعضا را جستجو کنید، پروفایل‌ها را ببینید و موقعیت هر عضو را مدیریت کنید.',
    'Minimum stake (HDC)':'حداقل استیک (HDC)','Original staked amount':'مقدار اصلی استیک‌شده','Position start':'شروع موقعیت',
    'Maturity / expiry':'سررسید / انقضا','Unlock request':'درخواست آزادسازی','Total profit':'مجموع سود','Total loss':'مجموع زیان',
    'HDC returned':'HDC بازگردانده‌شده','Returned at':'زمان بازگشت','POSITIONS':'موقعیت‌ها','ORIGINAL PRINCIPAL':'سرمایه اصلی',
    'TOTAL PROFIT':'مجموع سود','TOTAL LOSS':'مجموع زیان','POSITION WORKFLOW':'روند موقعیت','SEARCH FIELD':'فیلد جستجو',
    'SEARCH':'جستجو','GLOBAL MEMBER LOOKUP':'جستجوی سراسری اعضا','Search by card number, member ID, Tazkira, country, email or name. Open the member profile or all staking positions.':'با شماره کارت، شناسه عضو، تذکره، کشور، ایمیل یا نام جستجو کنید. پروفایل عضو یا همه موقعیت‌های استیکینگ را باز کنید.',
    'SEARCH BY':'جستجو بر اساس','SEARCH VALUE':'مقدار جستجو','SEARCH RESULTS':'نتایج جستجو','Country not provided':'کشور ارائه نشده است',
    'Mobile not provided':'شماره موبایل ارائه نشده است','MEMBER ACCOUNT':'حساب عضو','Member Profile':'پروفایل عضو',
    'Verified profile, identity, account and wallet information.':'اطلاعات تأییدشده پروفایل، هویت، حساب و کیف پول.',
    'Personal Information':'اطلاعات شخصی','Wallet Summary':'خلاصه کیف پول','HDC Staking Position':'موقعیت استیکینگ HDC',
    'MEMBER STAKING RECORDS':'سوابق استیکینگ عضو','All Member Positions':'همه موقعیت‌های عضو',
    'INDIVIDUAL POSITION RECORD':'سابقه موقعیت فردی','Position Details':'جزئیات موقعیت',
    'Complete user, position, financial and administrative history from the existing database.':'تاریخچه کامل کاربر، موقعیت، امور مالی و مدیریت از پایگاه داده موجود.',
    'Member Information':'اطلاعات عضو','Position Information':'اطلاعات موقعیت','Administrative Actions':'اقدامات مدیریتی',
    'Returned Wallet Transaction':'تراکنش بازگشت به کیف پول','AUDITED FINANCIAL EDIT':'ویرایش مالی حسابرسی‌شده',
    'Edit Position':'ویرایش موقعیت','Change the original staked principal. The matching wallet balance and staked total are adjusted in the same secure database transaction.':'سرمایه اصلی استیک‌شده را تغییر دهید. موجودی متناظر کیف پول و مجموع استیک‌شده در همان تراکنش امن پایگاه داده تنظیم می‌شود.',
    'NEW ORIGINAL PRINCIPAL (HDC)':'سرمایه اصلی جدید (HDC)','ADMINISTRATOR NOTE (REQUIRED)':'یادداشت مدیر (الزامی)',
    'FINAL ADMINISTRATOR REVIEW':'بررسی نهایی مدیر','Confirm HDC Return':'تأیید بازگشت HDC',
    'Verify the member and original principal before approving this unlock request.':'پیش از تأیید درخواست آزادسازی، عضو و سرمایه اصلی را بررسی کنید.',
    'Pending, blocked, unlocked and reset staking positions':'موقعیت‌های استیکینگ در انتظار، مسدود، آزادشده و بازنشانی‌شده',
    'Accounts with a verified permanent-deletion request. The 24-hour waiting period is shown for each request.':'حساب‌هایی که درخواست تأییدشده حذف دائمی دارند. مدت انتظار ۲۴ ساعته برای هر درخواست نمایش داده می‌شود.',
    'Search Type':'نوع جستجو','Search Information':'اطلاعات جستجو','User Information':'اطلاعات کاربر',
    'Full Name':'نام کامل','Tazkira Number':'شماره تذکره','KYC Status':'وضعیت KYC','Account Status':'وضعیت حساب',
    'Request Reference':'مرجع درخواست','Requested At':'زمان درخواست','Scheduled Deletion':'زمان‌بندی حذف',
    'Time Until Due':'زمان باقی‌مانده','Ready for processing':'آماده پردازش','Deletion Reference ID':'شناسه مرجع حذف',
    'Deletion Date':'تاریخ حذف','Today':'امروز','This Week':'این هفته','This Month':'این ماه','This Year':'امسال',
    'All Accounts':'همه حساب‌ها','Total Leaders':'مجموع سرگروه‌ها','Referral Members':'اعضای معرفی‌شده','Commission Summary':'خلاصه کمیسیون',
    'Scheduled Commission':'کمیسیون زمان‌بندی‌شده','Commission Paid Today':'کمیسیون پرداخت‌شده امروز','Paid This Year':'پرداخت‌شده در سال جاری',
    'Date':'تاریخ','Leader':'سرگروه','Invited Member':'عضو دعوت‌شده','Position ID':'شناسه موقعیت','Amount':'مقدار',
    'Referral Center':'مرکز معرفی','Invite friends and track your referral network.':'دوستان خود را دعوت کنید و شبکه معرفی خود را دنبال کنید.',
    'Invite friends, grow your network and follow your HDC rewards.':'دوستان خود را دعوت کنید، شبکه خود را گسترش دهید و پاداش‌های HDC را دنبال کنید.',
    'Total Referrals':'مجموع معرفی‌ها','Commission Paid':'کمیسیون پرداخت‌شده','Pending Commission':'کمیسیون در انتظار',
    'YOUR INVITATION LINK':'پیوند دعوت شما','Share your personal link':'پیوند شخصی خود را به اشتراک بگذارید',
    'Invite new members using your unique referral link.':'با استفاده از پیوند اختصاصی خود اعضای جدید دعوت کنید.',
    'Your Referral Code:':'کد معرفی شما:','Copy Link':'کپی پیوند','COMMISSION LEVELS':'سطوح کمیسیون',
    'No commission levels configured.':'هیچ سطح کمیسیونی تنظیم نشده است.','YOUR INVITED MEMBERS':'اعضای دعوت‌شده شما',
    'Referral Network':'شبکه معرفی','Active Positions':'موقعیت‌های فعال','Staked HDC':'HDC استیک‌شده',
    'No invited members yet.':'هنوز عضوی دعوت نکرده‌اید.','REWARD ACTIVITY':'فعالیت پاداش‌ها',
    'Commission History':'تاریخچه کمیسیون','No commission payments yet.':'هنوز کمیسیونی پرداخت نشده است.',
    'REFERRAL CENTER':'مرکز معرفی','Your personal invitation dashboard.':'داشبورد دعوت شخصی شما.',
    'Unable to load referral information:':'بارگذاری اطلاعات معرفی ممکن نیست:','REFERRAL MANAGEMENT':'مدیریت معرفی',
    'All Referral Tools':'همه ابزارهای معرفی','Find a Referral Leader':'جستجوی سرگروه معرفی',
    'Select Search Type':'نوع جستجو را انتخاب کنید','Enter Search Information':'اطلاعات جستجو را وارد کنید',
    'Enter the selected name, ID or number':'نام، شناسه یا شماره انتخاب‌شده را وارد کنید','Referral Leader Results':'نتایج سرگروه معرفی',
    'Leader ID / Tazkira':'شناسه سرگروه / تذکره','Referral Code':'کد معرفی','Total Referrals':'مجموع معرفی‌ها',
    'Active Referrals':'معرفی‌های فعال','Paid HDC':'HDC پرداخت‌شده','Pending HDC':'HDC در انتظار','Status':'وضعیت','Details':'جزئیات',
    'No referral leaders found. Try another search value.':'سرگروه معرفی یافت نشد. مقدار جستجوی دیگری را امتحان کنید.',
    'View Details':'مشاهده جزئیات','View History':'مشاهده تاریخچه','Unblock':'رفع مسدودی',
    'No blocked leaders.':'هیچ سرگروه مسدودی وجود ندارد.','No commission payments recorded for this leader.':'هیچ پرداخت کمیسیونی برای این سرگروه ثبت نشده است.',
    'Send Message to Leader':'ارسال پیام به سرگروه','Send Message':'ارسال پیام','Message title':'عنوان پیام',
    'Write your message':'پیام خود را بنویسید','Direct Referrals':'معرفی‌های مستقیم','Inactive Referrals':'معرفی‌های غیرفعال',
    'Team Staked HDC':'HDC استیک‌شده تیم','Net Profit / Loss':'سود / زیان خالص','Paid Commission':'کمیسیون پرداخت‌شده',
    'Referral Members by Level':'اعضای معرفی‌شده بر اساس سطح','Commission by Level':'کمیسیون بر اساس سطح',
    'Complete Referral Network':'شبکه کامل معرفی','No referral members found.':'هیچ عضو معرفی‌شده‌ای یافت نشد.',
    'Profile Information':'اطلاعات پروفایل','Referral Information':'اطلاعات معرفی',
    'Edit each level percentage and switch it ON or OFF. Rate changes apply to new staking positions; existing positions keep their saved rate.':'درصد هر سطح را ویرایش و آن را روشن یا خاموش کنید. تغییر نرخ برای موقعیت‌های جدید استیکینگ اعمال می‌شود؛ موقعیت‌های قبلی نرخ ثبت‌شده خود را حفظ می‌کنند.',
    'Default rates: Level 1 = 5%, Level 2 = 4%, Level 3 = 3%, Level 4 = 2%, Level 5 = 1%.':'نرخ‌های پیش‌فرض: سطح ۱ = ۵٪، سطح ۲ = ۴٪، سطح ۳ = ۳٪، سطح ۴ = ۲٪، سطح ۵ = ۱٪.',
    'Percent':'درصد','Action':'عملیات','Add Level':'افزودن سطح','Level number':'شماره سطح','Commission %':'درصد کمیسیون',
    'Program Status':'وضعیت برنامه','Referral System ON':'سیستم معرفی فعال','OFF pauses new referral commission schedules and payouts. Existing member and payment history is preserved.':'خاموش کردن، برنامه‌ریزی و پرداخت کمیسیون‌های جدید معرفی را متوقف می‌کند. سوابق اعضا و پرداخت‌های قبلی حفظ می‌شود.',
    'Current Configuration':'تنظیمات فعلی','Configured Commission Levels':'سطوح کمیسیون تنظیم‌شده','Highest Level Number':'بالاترین شماره سطح',
    'Distribution Mode':'روش توزیع','Distribution Days':'روزهای توزیع','Commission Asset HDC':'دارایی کمیسیون HDC',
    'Save Program Status':'ذخیره وضعیت برنامه','Existing Commission Levels':'سطوح کمیسیون موجود',
    'Each level has its own editable commission percentage and ON/OFF switch. Changes are saved for that level only.':'هر سطح درصد کمیسیون قابل ویرایش و کلید روشن/خاموش مخصوص خود را دارد. تغییرات فقط برای همان سطح ذخیره می‌شوند.',
    'Daily Distribution':'توزیع روزانه','This existing distribution setting is retained. It does not change the 360-day staking rule.':'این تنظیم فعلی توزیع حفظ می‌شود و قانون استیکینگ ۳۶۰ روزه را تغییر نمی‌دهد.',
    'Distribution Days (1–360)':'روزهای توزیع (۱ تا ۳۶۰)','New settings apply to newly created referral commission schedules. Existing schedules retain their saved configuration.':'تنظیمات جدید برای برنامه‌های کمیسیون معرفی تازه اعمال می‌شوند. برنامه‌های قبلی تنظیمات ذخیره‌شده خود را حفظ می‌کنند.',
    'Save Distribution Settings':'ذخیره تنظیمات توزیع','All Time':'تمام زمان','Last 7 Days':'۷ روز گذشته','Refresh':'تازه‌سازی',
    'Member Email':'ایمیل عضو','Invited By':'دعوت‌شده توسط','Network Level':'سطح شبکه','Direct Invites':'دعوت‌های مستقیم',
    'Total Network':'کل شبکه','Joined':'عضو شده','No referral-enabled accounts found.':'هیچ حساب فعال در سیستم معرفی یافت نشد.',
    'Referral Management':'مدیریت معرفی','Leaders, levels, commissions and statistics':'سرگروه‌ها، سطوح، کمیسیون‌ها و آمار',
    'Please enter a valid email address.':'لطفاً نشانی ایمیل معتبر وارد کنید.','Please try again.':'لطفاً دوباره تلاش کنید.',
    'Loading…':'در حال بارگذاری…','Search':'جستجو','Filter':'فیلتر','Save':'ذخیره','Cancel':'لغو','Close':'بستن',
    'Back':'بازگشت','Next':'بعدی','Previous':'قبلی','All':'همه','No records found.':'هیچ سابقه‌ای یافت نشد.',
    'No results found.':'هیچ نتیجه‌ای یافت نشد.','Try again':'دوباره تلاش کنید','Please wait…':'لطفاً منتظر بمانید…'
  });

  Object.assign(ar, {
    'SECURE MEMBER PLATFORM':'منصة أعضاء آمنة','First Name':'الاسم الأول','Last Name':'اسم العائلة','Mobile Number':'رقم الهاتف المحمول',
    'Password':'كلمة المرور','Confirm Password':'تأكيد كلمة المرور','CONTINUE':'متابعة','Back to Home':'العودة إلى الرئيسية',
    'Forgot Password?':'هل نسيت كلمة المرور؟',"Don't have an account?":'ليس لديك حساب؟','Create Account':'إنشاء حساب',
    'RESET YOUR PASSWORD':'إعادة تعيين كلمة المرور','Enter the email address linked to your account. We will send a recovery code by email.':'أدخل عنوان البريد الإلكتروني المرتبط بحسابك. سنرسل رمز الاستعادة عبر البريد الإلكتروني.',
    'SEND 6-DIGIT CODE':'إرسال رمز من ٦ أرقام','6-Digit Verification Code':'رمز التحقق المكوّن من ٦ أرقام','VERIFY CODE':'تحقق من الرمز',
    'Resend code':'إعادة إرسال الرمز','Change email':'تغيير البريد الإلكتروني','New Password':'كلمة مرور جديدة','SAVE NEW PASSWORD':'حفظ كلمة المرور الجديدة',
    'Your password has been updated. You can now log in.':'تم تحديث كلمة المرور. يمكنك تسجيل الدخول الآن.','Back to Login':'العودة إلى تسجيل الدخول',
    'ADMIN CONTROL':'إدارة المشرف','All administration tools, systems and processes':'جميع أدوات الإدارة والأنظمة والإجراءات',
    'CONVERT':'تحويل','SEND':'إرسال','STATS':'الإحصائيات','SOCIAL':'التواصل الاجتماعي','Website and Telegram support':'دعم الموقع وتيليجرام',
    'Choose one of the four official ways to contact HEWAD COIN support.':'اختر إحدى الطرق الرسمية الأربع للتواصل مع دعم HEWAD COIN.',
    'Telegram Support':'دعم تيليجرام','Contact the official HEWAD COIN Telegram support.':'تواصل مع دعم HEWAD COIN الرسمي على تيليجرام.',
    'Email Support':'دعم البريد الإلكتروني','Send a message to our official support email.':'أرسل رسالة إلى بريد الدعم الرسمي.',
    'AI Support':'دعم الذكاء الاصطناعي','Get quick answers from the HEWAD COIN AI assistant.':'احصل على إجابات سريعة من مساعد HEWAD COIN الذكي.',
    'Website Support':'دعم الموقع','Chat directly with the HEWAD COIN support team.':'تحدث مباشرة مع فريق دعم HEWAD COIN.',
    'Back to Support':'العودة إلى الدعم','● Secure chat':'● محادثة آمنة',
    'This conversation is closed. Start a new conversation to contact support.':'هذه المحادثة مغلقة. ابدأ محادثة جديدة للتواصل مع الدعم.',
    'Photo ≤ 5 MB · Voice ≤ 15 MB':'صورة ≤ ٥ ميغابايت · صوت ≤ ١٥ ميغابايت',
    'MY WALLET':'محفظتي','HEWAD COIN BALANCES':'أرصدة HEWAD COIN','US Dollar':'الدولار الأمريكي','Afghan Afghani':'الأفغاني',
    'WALLET SERVICES':'خدمات المحفظة','DEPOSIT HDC':'إيداع HDC','Card Number or Email Address':'رقم البطاقة أو عنوان البريد الإلكتروني',
    'DEPOSIT AFN':'إيداع الأفغاني','HesabPay · Afghan Afghani':'حساب‌پی · الأفغاني','DEPOSIT USDT':'إيداع USDT',
    'BEP20 · BSC Network':'شبكة BEP20 · BSC','TRANSACTIONS':'المعاملات','AFN · HDC · USDT deposit history':'سجل إيداعات AFN وHDC وUSDT',
    'RECEIVE HDC':'استلام HDC','Share either your HEWAD COIN Card Number or verified Email Address with the sender. They can send HDC to you using the existing Send Hewad service.':'شارك رقم بطاقة HEWAD COIN أو عنوان بريدك الإلكتروني المؤكد مع المرسل. يمكنه إرسال HDC إليك باستخدام خدمة Send Hewad الحالية.',
    'CARD NUMBER':'رقم البطاقة','EMAIL ADDRESS':'عنوان البريد الإلكتروني','RECEIVE DETAILS':'تفاصيل الاستلام',
    'When another eligible member completes an HDC transfer to your Card Number or Email Address, the received HDC is credited to your wallet automatically. The existing 1% transfer fee and account-verification rules remain unchanged.':'عندما يحوّل عضو مؤهل آخر HDC إلى رقم بطاقتك أو بريدك الإلكتروني، تُضاف العملات المستلمة تلقائياً إلى محفظتك. تبقى رسوم التحويل الحالية البالغة ١٪ وقواعد التحقق من الحساب دون تغيير.',
    'TRANSACTION HISTORY':'سجل المعاملات','Complete HEWAD COIN activity — deposits, conversions, transfers, mining, staking, fees and withdrawals.':'جميع أنشطة HEWAD COIN — الإيداعات والتحويلات والتعدين والتخزين والرسوم والسحوبات.',
    'ALL RECORDS':'جميع السجلات','INCOMING':'الوارد','OUTGOING':'الصادر','INCOME':'الدخل','REFRESH':'تحديث','Loading your activity…':'جارٍ تحميل نشاطك…',
    'CONVERT MY BALANCES':'تحويل أرصدتي','MY BALANCES':'أرصدتي','USD BALANCE':'رصيد الدولار',
    'HEWAD COIN BALANCE':'رصيد HEWAD COIN','AFN BALANCE':'رصيد الأفغاني','CURRENCY EXCHANGE':'صرف العملات',
    'Select currencies and enter an amount':'اختر العملات وأدخل المبلغ','LIVE':'مباشر','FROM':'من','SELECT CURRENCY':'اختر العملة',
    'TO':'إلى','AMOUNT':'المبلغ','MAX':'الحد الأقصى','One Coin Rate':'سعر العملة الواحدة','Total Amount':'المبلغ الإجمالي',
    'Fee':'الرسوم','NET TRANSFER':'التحويل الصافي','CONTINUE':'متابعة','Exchange rates and fees are configured by HEWAD COIN.':'يتم تحديد أسعار الصرف والرسوم بواسطة HEWAD COIN.',
    'CONFIRM CONVERSION':'تأكيد التحويل','Review the conversion details.':'راجع تفاصيل التحويل.','RATE':'السعر','FEE':'الرسوم',
    'NET AMOUNT':'المبلغ الصافي','CONFIRM':'تأكيد','CONVERSION SUCCESSFUL':'تم التحويل بنجاح',
    'Your wallet balances have been updated.':'تم تحديث أرصدة محفظتك.','DONE':'تم','BACK':'رجوع',
    'Code expires in 05:00':'تنتهي صلاحية الرمز خلال ٠٥:٠٠','6-digit code':'رمز من ٦ أرقام','VERIFY EMAIL':'تحقق من البريد الإلكتروني',
    'Resend Code in 60s':'إعادة إرسال الرمز خلال ٦٠ ثانية','Enter New Password':'أدخل كلمة مرور جديدة',
    'Confirm New Password':'أكد كلمة المرور الجديدة','CONFIRM & UPDATE PASSWORD':'تأكيد وتحديث كلمة المرور',
    'Your account password has been changed successfully. You can now continue using your HEWAD COIN account.':'تم تغيير كلمة مرور حسابك بنجاح. يمكنك الآن متابعة استخدام حساب HEWAD COIN.',
    'BACK TO YOUR ACCOUNT':'العودة إلى حسابك','Account Security':'أمان الحساب','Change Email':'تغيير البريد الإلكتروني',
    'Change Phone Number':'تغيير رقم الهاتف','Connect your Telegram account':'اربط حساب تيليجرام الخاص بك',
    'Choose your display theme':'اختر مظهر العرض','System':'النظام','Follow your device appearance':'اتبع مظهر جهازك',
    'Dark':'داكن','Dark interface':'واجهة داكنة','White / Light':'أبيض / فاتح','Light interface':'واجهة فاتحة',
    'Your Referral Details':'تفاصيل الإحالة الخاصة بك','Inviter / Leader':'الداعي / القائد','Total Invited Users':'إجمالي المستخدمين المدعوين',
    'Active Referrals':'الإحالات النشطة','Coins Received':'العملات المستلمة','Pending Coins':'العملات المعلقة',
    'Your Invited Members':'الأعضاء الذين دعوتهم','Member':'عضو','Level':'المستوى','Stake':'التخزين','Unable to load referrals':'تعذر تحميل الإحالات',
    'Identity Verification':'التحقق من الهوية','Feature Access':'الوصول إلى الميزات','Available':'متاح','KYC required':'مطلوب التحقق KYC',
    'Unable to load KYC':'تعذر تحميل KYC','No matching KYC applications':'لا توجد طلبات KYC مطابقة',
    'No KYC applications have been submitted yet':'لم يتم تقديم أي طلب KYC بعد',
    'Try another value or choose a different search field.':'جرّب قيمة أخرى أو اختر حقل بحث مختلفاً.',
    'New KYC submissions will appear here automatically.':'ستظهر طلبات KYC الجديدة هنا تلقائياً.',
    'Loading KYC applications…':'جارٍ تحميل طلبات KYC…','Searching KYC applications...':'جارٍ البحث عن طلبات KYC...',
    'KYC Applicant':'مقدم طلب KYC','Passport page':'صفحة جواز السفر','Selfie':'صورة شخصية','Tazkira front':'الوجه الأمامي للتذكرة','Tazkira back':'الوجه الخلفي للتذكرة',
    'Write the rejection reason. This message will be sent to the member:':'اكتب سبب الرفض. سيتم إرسال هذه الرسالة إلى العضو:',
    'A rejection reason is required.':'سبب الرفض مطلوب.','KYC approved. The member card is now activated.':'تمت الموافقة على KYC. تم تفعيل بطاقة العضو الآن.',
    'KYC rejected. The reason was sent to the member.':'تم رفض KYC. تم إرسال السبب إلى العضو.','The review could not be confirmed.':'تعذر تأكيد المراجعة.',
    'Position Management':'إدارة مراكز التخزين','Clear, secure administration of member staking positions, unlock requests and financial records.':'إدارة واضحة وآمنة لمراكز تخزين الأعضاء وطلبات فك القفل والسجلات المالية.',
    'All Position Management':'إدارة جميع المراكز','Search members, view profiles and manage every member position.':'ابحث عن الأعضاء واعرض الملفات الشخصية وأدر مركز كل عضو.',
    'Minimum stake (HDC)':'الحد الأدنى للتخزين (HDC)','Original staked amount':'المبلغ الأصلي المخزن','Position start':'بداية المركز',
    'Maturity / expiry':'الاستحقاق / الانتهاء','Unlock request':'طلب فك القفل','Total profit':'إجمالي الربح','Total loss':'إجمالي الخسارة',
    'HDC returned':'HDC المعاد','Returned at':'تاريخ الإعادة','POSITIONS':'المراكز','ORIGINAL PRINCIPAL':'رأس المال الأصلي',
    'TOTAL PROFIT':'إجمالي الربح','TOTAL LOSS':'إجمالي الخسارة','POSITION WORKFLOW':'سير عمل المركز','SEARCH FIELD':'حقل البحث',
    'SEARCH':'بحث','GLOBAL MEMBER LOOKUP':'البحث العام عن الأعضاء','Search by card number, member ID, Tazkira, country, email or name. Open the member profile or all staking positions.':'ابحث برقم البطاقة أو معرف العضو أو التذكرة أو البلد أو البريد الإلكتروني أو الاسم. افتح ملف العضو أو جميع مراكز التخزين.',
    'SEARCH BY':'البحث حسب','SEARCH VALUE':'قيمة البحث','SEARCH RESULTS':'نتائج البحث','Country not provided':'لم يتم تقديم البلد',
    'Mobile not provided':'لم يتم تقديم رقم الهاتف','MEMBER ACCOUNT':'حساب العضو','Member Profile':'ملف العضو',
    'Verified profile, identity, account and wallet information.':'معلومات الملف الشخصي والهوية والحساب والمحفظة المؤكدة.',
    'Personal Information':'المعلومات الشخصية','Wallet Summary':'ملخص المحفظة','HDC Staking Position':'مركز تخزين HDC',
    'MEMBER STAKING RECORDS':'سجلات تخزين العضو','All Member Positions':'جميع مراكز العضو',
    'INDIVIDUAL POSITION RECORD':'سجل المركز الفردي','Position Details':'تفاصيل المركز',
    'Complete user, position, financial and administrative history from the existing database.':'السجل الكامل للمستخدم والمركز والبيانات المالية والإدارية من قاعدة البيانات الحالية.',
    'Member Information':'معلومات العضو','Position Information':'معلومات المركز','Administrative Actions':'الإجراءات الإدارية',
    'Returned Wallet Transaction':'معاملة الإعادة إلى المحفظة','AUDITED FINANCIAL EDIT':'تعديل مالي خاضع للتدقيق',
    'Edit Position':'تعديل المركز','Change the original staked principal. The matching wallet balance and staked total are adjusted in the same secure database transaction.':'غيّر رأس المال الأصلي المخزن. يتم تعديل رصيد المحفظة المقابل وإجمالي المبلغ المخزن ضمن معاملة قاعدة البيانات الآمنة نفسها.',
    'NEW ORIGINAL PRINCIPAL (HDC)':'رأس المال الأصلي الجديد (HDC)','ADMINISTRATOR NOTE (REQUIRED)':'ملاحظة المسؤول (مطلوبة)',
    'FINAL ADMINISTRATOR REVIEW':'المراجعة النهائية للمسؤول','Confirm HDC Return':'تأكيد إعادة HDC',
    'Verify the member and original principal before approving this unlock request.':'تحقق من العضو ورأس المال الأصلي قبل الموافقة على طلب فك القفل.',
    'Pending, blocked, unlocked and reset staking positions':'مراكز التخزين المعلقة والمحظورة والمفتوحة والمعاد ضبطها',
    'Accounts with a verified permanent-deletion request. The 24-hour waiting period is shown for each request.':'الحسابات التي لديها طلب حذف دائم مؤكد. تظهر فترة الانتظار البالغة ٢٤ ساعة لكل طلب.',
    'Search Type':'نوع البحث','Search Information':'معلومات البحث','User Information':'معلومات المستخدم',
    'Full Name':'الاسم الكامل','Tazkira Number':'رقم التذكرة','KYC Status':'حالة KYC','Account Status':'حالة الحساب',
    'Request Reference':'مرجع الطلب','Requested At':'وقت الطلب','Scheduled Deletion':'موعد الحذف المجدول',
    'Time Until Due':'الوقت المتبقي','Ready for processing':'جاهز للمعالجة','Deletion Reference ID':'معرف مرجع الحذف',
    'Deletion Date':'تاريخ الحذف','Today':'اليوم','This Week':'هذا الأسبوع','This Month':'هذا الشهر','This Year':'هذا العام',
    'All Accounts':'جميع الحسابات','Total Leaders':'إجمالي القادة','Referral Members':'أعضاء الإحالة','Commission Summary':'ملخص العمولة',
    'Scheduled Commission':'العمولة المجدولة','Commission Paid Today':'العمولة المدفوعة اليوم','Paid This Year':'المدفوع هذا العام',
    'Date':'التاريخ','Leader':'القائد','Invited Member':'العضو المدعو','Position ID':'معرف المركز','Amount':'المبلغ',
    'Referral Center':'مركز الإحالة','Invite friends and track your referral network.':'ادعُ أصدقاءك وتابع شبكة الإحالة الخاصة بك.',
    'Invite friends, grow your network and follow your HDC rewards.':'ادعُ أصدقاءك ووسّع شبكتك وتابع مكافآت HDC الخاصة بك.',
    'Total Referrals':'إجمالي الإحالات','Commission Paid':'العمولة المدفوعة','Pending Commission':'العمولة المعلقة',
    'YOUR INVITATION LINK':'رابط الدعوة الخاص بك','Share your personal link':'شارك رابطك الشخصي',
    'Invite new members using your unique referral link.':'ادعُ أعضاء جدد باستخدام رابط الإحالة الفريد الخاص بك.',
    'Your Referral Code:':'رمز الإحالة الخاص بك:','Copy Link':'نسخ الرابط','COMMISSION LEVELS':'مستويات العمولة',
    'No commission levels configured.':'لم يتم إعداد مستويات للعمولة.','YOUR INVITED MEMBERS':'الأعضاء الذين دعوتهم',
    'Referral Network':'شبكة الإحالة','Active Positions':'المراكز النشطة','Staked HDC':'HDC المخزن',
    'No invited members yet.':'لم تدعُ أي أعضاء بعد.','REWARD ACTIVITY':'نشاط المكافآت',
    'Commission History':'سجل العمولات','No commission payments yet.':'لم يتم دفع أي عمولات بعد.',
    'REFERRAL CENTER':'مركز الإحالة','Your personal invitation dashboard.':'لوحة الدعوات الشخصية الخاصة بك.',
    'Unable to load referral information:':'تعذر تحميل معلومات الإحالة:','REFERRAL MANAGEMENT':'إدارة الإحالات',
    'All Referral Tools':'جميع أدوات الإحالة','Find a Referral Leader':'البحث عن قائد إحالة',
    'Select Search Type':'اختر نوع البحث','Enter Search Information':'أدخل معلومات البحث',
    'Enter the selected name, ID or number':'أدخل الاسم أو المعرف أو الرقم المحدد','Referral Leader Results':'نتائج قائد الإحالة',
    'Leader ID / Tazkira':'معرف القائد / التذكرة','Referral Code':'رمز الإحالة','Total Referrals':'إجمالي الإحالات',
    'Active Referrals':'الإحالات النشطة','Paid HDC':'HDC المدفوع','Pending HDC':'HDC المعلق','Status':'الحالة','Details':'التفاصيل',
    'No referral leaders found. Try another search value.':'لم يتم العثور على قادة إحالة. جرّب قيمة بحث أخرى.',
    'View Details':'عرض التفاصيل','View History':'عرض السجل','Unblock':'إلغاء الحظر',
    'No blocked leaders.':'لا يوجد قادة محظورون.','No commission payments recorded for this leader.':'لم يتم تسجيل مدفوعات عمولة لهذا القائد.',
    'Send Message to Leader':'إرسال رسالة إلى القائد','Send Message':'إرسال رسالة','Message title':'عنوان الرسالة',
    'Write your message':'اكتب رسالتك','Direct Referrals':'الإحالات المباشرة','Inactive Referrals':'الإحالات غير النشطة',
    'Team Staked HDC':'HDC المخزن للفريق','Net Profit / Loss':'صافي الربح / الخسارة','Paid Commission':'العمولة المدفوعة',
    'Referral Members by Level':'أعضاء الإحالة حسب المستوى','Commission by Level':'العمولة حسب المستوى',
    'Complete Referral Network':'شبكة الإحالة الكاملة','No referral members found.':'لم يتم العثور على أعضاء إحالة.',
    'Profile Information':'معلومات الملف الشخصي','Referral Information':'معلومات الإحالة',
    'Edit each level percentage and switch it ON or OFF. Rate changes apply to new staking positions; existing positions keep their saved rate.':'عدّل نسبة كل مستوى وشغّله أو أوقفه. تُطبّق تغييرات النسبة على مراكز التخزين الجديدة؛ وتحتفظ المراكز الحالية بالنسبة المحفوظة.',
    'Default rates: Level 1 = 5%, Level 2 = 4%, Level 3 = 3%, Level 4 = 2%, Level 5 = 1%.':'النسب الافتراضية: المستوى ١ = ٥٪، المستوى ٢ = ٤٪، المستوى ٣ = ٣٪، المستوى ٤ = ٢٪، المستوى ٥ = ١٪.',
    'Percent':'النسبة المئوية','Action':'الإجراء','Add Level':'إضافة مستوى','Level number':'رقم المستوى','Commission %':'نسبة العمولة',
    'Program Status':'حالة البرنامج','Referral System ON':'نظام الإحالة نشط','OFF pauses new referral commission schedules and payouts. Existing member and payment history is preserved.':'يؤدي الإيقاف إلى تعليق جداول العمولات الجديدة ومدفوعاتها. ويتم الاحتفاظ بسجل الأعضاء والمدفوعات السابقة.',
    'Current Configuration':'الإعداد الحالي','Configured Commission Levels':'مستويات العمولة المضبوطة','Highest Level Number':'أعلى رقم مستوى',
    'Distribution Mode':'طريقة التوزيع','Distribution Days':'أيام التوزيع','Commission Asset HDC':'أصل العمولة HDC',
    'Save Program Status':'حفظ حالة البرنامج','Existing Commission Levels':'مستويات العمولة الحالية',
    'Each level has its own editable commission percentage and ON/OFF switch. Changes are saved for that level only.':'لكل مستوى نسبة عمولة قابلة للتعديل ومفتاح تشغيل/إيقاف خاص به. تُحفظ التغييرات لذلك المستوى فقط.',
    'Daily Distribution':'التوزيع اليومي','This existing distribution setting is retained. It does not change the 360-day staking rule.':'يتم الاحتفاظ بإعداد التوزيع الحالي. ولا يغيّر قاعدة التخزين لمدة ٣٦٠ يوماً.',
    'Distribution Days (1–360)':'أيام التوزيع (١–٣٦٠)','New settings apply to newly created referral commission schedules. Existing schedules retain their saved configuration.':'تُطبّق الإعدادات الجديدة على جداول عمولات الإحالة التي يتم إنشاؤها حديثاً. وتحتفظ الجداول الحالية بإعداداتها المحفوظة.',
    'Save Distribution Settings':'حفظ إعدادات التوزيع','All Time':'كل الوقت','Last 7 Days':'آخر ٧ أيام','Refresh':'تحديث',
    'Member Email':'بريد العضو','Invited By':'تمت دعوته بواسطة','Network Level':'مستوى الشبكة','Direct Invites':'الدعوات المباشرة',
    'Total Network':'إجمالي الشبكة','Joined':'انضم','No referral-enabled accounts found.':'لم يتم العثور على حسابات مفعّل بها نظام الإحالة.',
    'Referral Management':'إدارة الإحالات','Leaders, levels, commissions and statistics':'القادة والمستويات والعمولات والإحصائيات',
    'Please enter a valid email address.':'يرجى إدخال عنوان بريد إلكتروني صالح.','Please try again.':'يرجى المحاولة مرة أخرى.',
    'Loading…':'جارٍ التحميل…','Search':'بحث','Filter':'تصفية','Save':'حفظ','Cancel':'إلغاء','Close':'إغلاق',
    'Back':'رجوع','Next':'التالي','Previous':'السابق','All':'الكل','No records found.':'لم يتم العثور على سجلات.',
    'No results found.':'لم يتم العثور على نتائج.','Try again':'حاول مرة أخرى','Please wait…':'يرجى الانتظار…'
  });

  /* Word-level fallback covers short labels and phrases created dynamically by modules. */

  Object.assign(ps, {
    'Country':'هېواد','Invited User':'بلل شوی کاروونکی','Send':'لېږل','HEWAD COIN · CONTROL CENTER':'HEWAD COIN · د کنټرول مرکز',
    'English':'انګلیسي','LOGIN TO YOUR ACCOUNT':'خپل حساب ته ننوځئ','CONTINUE WITH GOOGLE':'له ګوګل سره دوام ورکړئ',
    "Don't have an account?":'حساب نه لرئ؟','0 HDC':'۰ HDC','0 AFN':'۰ AFN','STAKING':'سټېکینګ','GIFT':'ډالۍ','MINING':'ماینینګ',
    'AMBASSADOR':'استازی','REFERRAL':'ریفرل','Hewad Coin:':'HEWAD COIN:','USD:':'ډالر:','AFN:':'افغانۍ:',
    '← Home':'← کور','HEWAD COIN · MEMBER CARE':'HEWAD COIN · د غړو پاملرنه','HEWAD COIN · Member Care':'HEWAD COIN · د غړو پاملرنه',
    'GOLD MEMBER':'د سرو زرو غړی','Telegram Link':'ټیلیګرام لینک','Not Connected':'نه دی نښلول شوی','Change':'بدلول',
    'ABOUT':'په اړه','About Hewad Coin':'د HEWAD COIN په اړه','Terms & Conditions':'شرایط او مقررات',
    'Contact Us':'له موږ سره اړیکه','ACCOUNT':'حساب','Logout':'وتل','Delete Account':'حساب ړنګول',
    'Manage your platform':'خپل پلېټفارم اداره کړئ','Website and Telegram support':'د وېبپاڼې او ټیلیګرام ملاتړ',
    'More management tools can be added here.':'نورې مدیریتي وسیلې دلته زیاتېدای شي.',
    'New KYC requests, KYC status updates, withdrawal requests and other system alerts will appear here after notifications are connected.':'د KYC نوې غوښتنې، د KYC حالت بدلونونه، د ایستلو غوښتنې او نور سیسټمي خبرتیاوې به د خبرتیاوو له نښلېدو وروسته دلته ښکاره شي.',
    'Manage Website Support messages and Telegram contact details.':'د وېبپاڼې د ملاتړ پیغامونه او د ټیلیګرام د اړیکې جزئیات اداره کړئ.',
    'Choose a username or phone number for members to contact.':'د غړو د اړیکې لپاره کارن نوم یا د ټیلیفون شمېره وټاکئ.',
    'View member conversations by date and reply with text, photos or voice.':'د غړو خبرې د نېټې له مخې وګورئ او د متن، انځور یا غږ له لارې ځواب ورکړئ.',
    'Set the official email address members can contact.':'هغه رسمي ایمیل ادرس وټاکئ چې غړي ورسره اړیکه نیولای شي.',
    '‹ Support':'‹ ملاتړ','Support Inbox':'د ملاتړ پیغامونه','All statuses':'ټول حالتونه','New':'نوی','Read':'لوستل شوی',
    'Replied':'ځواب ورکړل شوی','Closed':'تړل شوی','Select a conversation to read and reply.':'د لوستلو او ځواب لپاره خبرې وټاکئ.',
    '📋 Copy all':'📋 ټول کاپي کړئ','🔒 Close':'🔒 بندول','↻ Reopen':'↻ بیا پرانیستل','🗑️ Delete conversation':'🗑️ خبرې ړنګول',
    '🎙 Record voice':'🎙 غږ ثبتول','Set the official email address. Members will open their email app directly to contact this address.':'رسمي ایمیل ادرس وټاکئ. غړي به د اړیکې لپاره د ایمیل اپلېکېشن مستقیم پرانیزي.',
    'Official Support Email':'رسمي د ملاتړ ایمیل','Save Support Email':'د ملاتړ ایمیل ثبت کړئ','Telegram contact type':'د ټیلیګرام د اړیکې ډول',
    'Telegram Username':'د ټیلیګرام کارن نوم','Telegram Mobile Number':'د ټیلیګرام موبایل شمېره','Save Telegram Contact':'د ټیلیګرام اړیکه ثبت کړئ',
    'Only the Telegram username or mobile number is stored here. Telegram conversations are not displayed in the admin panel.':'دلته یوازې د ټیلیګرام کارن نوم یا موبایل شمېره ساتل کېږي. د ټیلیګرام خبرې د اډمین په پینل کې نه ښکاري.',
    'IDENTITY VERIFICATION':'د هویت تایید','Complete all steps to request your member card.':'د غړیتوب کارت غوښتلو لپاره ټول پړاوونه بشپړ کړئ.',
    'STEP 1 — PERSONAL DETAILS':'۱ پړاو — شخصي معلومات','STEP 2 — IDENTITY DETAILS':'۲ پړاو — د هویت معلومات',
    'Pakistan':'پاکستان','India':'هند','Other':'نور','Province / State':'ولایت / ایالت','Select Province':'ولایت وټاکئ',
    'National ID Number (Tazkira)':'د ملي پېژندپاڼې شمېره (تذکره)','Date of Birth':'د زېږېدو نېټه',
    'STEP 3 — DOCUMENT VERIFICATION':'۳ پړاو — د سند تایید','National ID — Front Side':'ملي پېژندپاڼه — مخ','National ID — Back Side':'ملي پېژندپاڼه — شا',
    'Upload Your Selfie':'خپل سلفي انځور پورته کړئ','Your request will remain Pending until an administrator reviews it.':'ستاسو غوښتنه به تر هغه په انتظار کې وي چې مدیر یې بیاکتنه وکړي.',
    'SUBMIT KYC':'د KYC غوښتنه وسپارئ','Not Connected':'نه دی نښلول شوی','Light / Dark':'روښانه / تیاره',
    'No conversations yet.':'تر اوسه خبرې نشته.','Start the conversation by sending a message.':'د پیغام په لېږلو خبرې پیل کړئ.',
    'Support email has not been configured yet.':'د ملاتړ ایمیل لا نه دی تنظیم شوی.','Telegram support has not been configured yet.':'د ټیلیګرام ملاتړ لا نه دی تنظیم شوی.',
    'Contact Human Support':'له انساني ملاتړ سره اړیکه','Chat History':'د خبرو تاریخچه','＋ New Conversation':'＋ نوې خبرې',
    'Write your message…':'خپل پیغام ولیکئ…','Write your reply…':'خپل ځواب ولیکئ…','Attach image':'انځور ونښلوئ',
    'Image attachment':'د انځور ضمیمه','Delete this conversation permanently?':'دا خبرې د تل لپاره ړنګې کړئ؟',
    'Delete this message?':'دا پیغام ړنګ کړئ؟','No support conversations yet.':'تر اوسه د ملاتړ خبرې نشته.',
    'No support requests found.':'د ملاتړ غوښتنې ونه موندل شوې.','Support email saved.':'د ملاتړ ایمیل ثبت شو.',
    'Telegram contact saved.':'د ټیلیګرام اړیکه ثبت شوه.','Message sent.':'پیغام ولېږل شو.',
    'Only JPG, PNG, or WEBP images up to 5 MB are allowed.':'یوازې JPG، PNG یا WEBP انځورونه تر ۵ MB پورې منل کېږي.',
    'Please sign in to use Support.':'د ملاتړ کارولو لپاره خپل حساب ته ننوځئ.',
    'Something went wrong. Please try again.':'یوه ستونزه رامنځته شوه. مهرباني وکړئ بیا هڅه وکړئ.',
    'AI Support is temporarily unavailable. Please try again later.':'د مصنوعي ځیرکتیا ملاتړ لنډمهاله شتون نه لري. وروسته بیا هڅه وکړئ.',
    'Start a new conversation':'نوې خبرې پیل کړئ','Choose image':'انځور وټاکئ','Account ID':'د حساب پېژندشمېره',
    'Last activity':'وروستی فعالیت','Delete conversation':'خبرې ړنګول','Close conversation':'خبرې بندول',
    'Reopen conversation':'خبرې بیا پرانیستل','Mobile number':'د موبایل شمېره','You do not have permission to manage support.':'تاسو د ملاتړ د مدیریت اجازه نه لرئ.',
    'Record voice':'غږ ثبت کړئ','Stop recording':'ثبتول ودروئ','Attach photo / audio':'انځور / غږ ونښلوئ',
    'Voice message':'غږیز پیغام','Remove attachment':'ضمیمه لرې کړئ','Photo up to 5 MB · Voice up to 15 MB':'انځور تر ۵ MB · غږ تر ۱۵ MB',
    'Use JPG, PNG or WEBP up to 5 MB, or audio up to 15 MB.':'تر ۵ MB پورې JPG، PNG یا WEBP انځور، یا تر ۱۵ MB پورې غږ وکاروئ.',
    'Microphone access is unavailable. Allow microphone access and use the secure website.':'مایکروفون ته لاسرسی نشته. د مایکروفون اجازه ورکړئ او خوندي وېبپاڼه وکاروئ.',
    'Voice recording is not supported by this browser.':'دا براوزر د غږ ثبتولو ملاتړ نه کوي.',
    'Enter a valid email address.':'سم ایمیل ادرس ولیکئ.','Enter a valid Telegram username.':'سم ټیلیګرام کارن نوم ولیکئ.',
    'Enter a valid phone number with country code.':'د هېواد له کوډ سره سمه ټیلیفون شمېره ولیکئ.',
    'HEWAD COIN (HDC)':'HEWAD COIN (HDC)','Rate unavailable':'نرخ شتون نه لري','Could not load fee settings.':'د فیس تنظیمات لوډ نه شول.',
    'Please sign in to use Convert.':'د تبادلې لپاره خپل حساب ته ننوځئ.','Unable to load wallet.':'والټ لوډ نه شو.',
    'Enter an amount greater than zero.':'له صفر څخه زیاته اندازه ولیکئ.','Insufficient available':'شته اندازه کافي نه ده',
    'The exchange rate is not configured.':'د تبادلې نرخ نه دی تنظیم شوی.','Conversion could not be completed.':'تبادله بشپړه نه شوه.',
    'Conversion failed. No balance was changed.':'تبادله ناکامه شوه. په بیلانس کې بدلون نه دی راغلی.',
    'HEWAD Change Password: Supabase client is unavailable.':'د HEWAD پاسورډ بدلول: د Supabase اتصال شتون نه لري.',
    'CHANGE PASSWORD':'پاسورډ بدل کړئ','Enter the email address registered to your HEWAD COIN account. We will send a six-digit verification code.':'د خپل HEWAD COIN حساب ثبت شوی ایمیل ادرس ولیکئ. موږ به شپږ عددي تایید کوډ درولېږو.',
    'Enter your email address':'خپل ایمیل ادرس ولیکئ',
    'HEWAD AI — drag to move between screen corners':'HEWAD AI — د سکرین کونجونو ترمنځ یې د لېږد لپاره راکاږئ',
    'HEWAD AI assistant':'HEWAD AI مرستیال','HEWAD COIN AI ASSISTANT':'د HEWAD COIN ځیرک مرستیال',
    'Website guidance · No actions executed':'د وېبپاڼې لارښود · هېڅ کړنه نه اجرا کېږي','Close assistant':'مرستیال بند کړئ',
    'Attach a screenshot or image':'سکرین‌شاټ یا انځور ونښلوئ','Ask about your HEWAD COIN account…':'د خپل HEWAD COIN حساب په اړه پوښتنه وکړئ…',
    'The assistant only explains and guides. You must complete all actions yourself on the website.':'مرستیال یوازې تشریح او لارښوونه کوي. ټولې کړنې باید خپله په وېبپاڼه کې بشپړې کړئ.',
    'Image could not be read':'انځور ولوستل نه شو','Please analyze this image and help me understand it.':'مهرباني وکړئ دا انځور وڅېړئ او په پوهېدو کې یې مرسته راسره وکړئ.',
    'AI request failed':'د AI غوښتنه ناکامه شوه','[Image attached]':'[انځور ونښلول شو]',
    'Failed to fetch':'معلومات ترلاسه نه شول','HEWAD web AI request failed':'د HEWAD وېب AI غوښتنه ناکامه شوه',
    'Referral Leaders':'د ریفرل مشران','Search and view complete leader profiles and referral performance':'د مشرانو بشپړ پروفایلونه او د ریفرل فعالیت ولټوئ او وګورئ',
    'Blocked Leaders':'بند شوي مشران','View blocked leaders and restore their referral status':'بند شوي مشران وګورئ او د ریفرل حالت یې بېرته فعال کړئ',
    'Level & Commission Control':'د کچې او کمېشن کنټرول','Edit level percentages, ON/OFF status and add new levels':'د کچو سلنې، ON/OFF حالت بدل او نوې کچې زیاتې کړئ',
    'All Statistics':'ټولې احصائیې','Review total referral activity and commission statistics':'د ریفرل ټول فعالیت او د کمېشن احصائیې وګورئ',
    'Referral Settings':'د ریفرل تنظیمات','Manage the global referral program settings':'د ریفرل پروګرام عمومي تنظیمات اداره کړئ',
    'All referral controls in one secure admin area.':'د ریفرل ټول کنټرولونه په یوه خوندي اډمین برخه کې.',
    'Admin-only referral controls and reports.':'یوازې د اډمین لپاره د ریفرل کنټرولونه او راپورونه.',
    '👤 Name':'👤 نوم','🪪 ID Number / Tazkira':'🪪 د پېژندپاڼې شمېره / تذکره',
    '💳 Card Number':'💳 د کارت شمېره','✉️ Email Address':'✉️ ایمیل ادرس','📞 Phone Number':'📞 د ټیلیفون شمېره',
    '🔗 Referral Code':'🔗 د ریفرل کوډ','👑 Referral Leaders':'👑 د ریفرل مشران',
    'Search by one selected identifier. First choose the type, then enter its value in the separate search row.':'د یوه ټاکل شوي پېژندونکي له مخې لټون وکړئ. لومړی ډول وټاکئ، بیا یې ارزښت په جلا برخه کې ولیکئ.',
    '⛔ Blocked':'⛔ بند شوی','🟢 Active':'🟢 فعال',
    'Blocked referral leaders, their invite totals, unpaid commission and full payment history.':'بند شوي د ریفرل مشران، د بلنو شمېر، نه ورکړل شوی کمېشن او د تادیاتو بشپړه تاریخچه.',
    'Leader Commission History':'د مشر د کمېشن تاریخچه','Complete commission payment history for this referral leader.':'د دې ریفرل مشر د کمېشن د تادیاتو بشپړه تاریخچه.',
    'Verification Number':'د تایید شمېره','Registration Date':'د ثبت نېټه','Card Created Date':'د کارت د جوړېدو نېټه',
    'HDC Wallet Balance':'د HDC والټ بیلانس','USD Wallet Balance':'د USD والټ بیلانس','AFN Wallet Balance':'د AFN والټ بیلانس',
    'Unblock Leader':'د مشر بندیز لرې کړئ','Block Leader':'مشر بند کړئ','Referral Leader Details':'د ریفرل مشر جزئیات',
    'Complete profile information and referral performance in separate sections.':'د پروفایل بشپړ معلومات او د ریفرل فعالیت په جلا برخو کې.',
    'Level Control':'د کچې کنټرول','Global controls for the referral program. Existing records and history are preserved.':'د ریفرل پروګرام عمومي کنټرولونه. موجود ریکارډونه او تاریخچه ساتل کېږي.',
    'Edit the percentage and ON/OFF switch for each level. Add the next level automatically.':'د هرې کچې سلنه او ON/OFF سویچ بدل کړئ. بله کچه په اتومات ډول زیاته کړئ.',
    'Referral activity and HDC commissions by selected period.':'د ټاکلې مودې له مخې د ریفرل فعالیت او HDC کمېشنونه.',
    'Every completed referral reward payment recorded in HDC.':'د ریفرل د هر بشپړ شوي انعام تادیه چې په HDC کې ثبت شوې ده.',
    'Referral Members':'د ریفرل غړي','All accounts with a referral code are listed here, including users who have not invited anyone yet.':'ټول هغه حسابونه دلته لېست کېږي چې د ریفرل کوډ لري، حتی هغه کاروونکي چې تر اوسه یې څوک نه دي بللي.',
    'No inviter':'بلونکی نشته','Referral link copied.':'د ریفرل لینک کاپي شو.','Leader unblocked.':'د مشر بندیز لرې شو.',
    'Blocked by administrator':'د مدیر له خوا بند شوی','Leader referral earnings updated.':'د مشر د ریفرل عاید تازه شو.',
    'Commission Level':'د کمېشن کچه','Enter a commission percentage from 0 to 100.':'د کمېشن سلنه له ۰ څخه تر ۱۰۰ پورې ولیکئ.',
    'Referral program status saved.':'د ریفرل پروګرام حالت ثبت شو.','Enter a whole number from 1 to 360 days.':'له ۱ څخه تر ۳۶۰ ورځو پورې بشپړه شمېره ولیکئ.',
    'Commission settings saved.':'د کمېشن تنظیمات ثبت شول.','Message sent to leader.':'مشر ته پیغام ولېږل شو.',
    'HEWAD multi-level Referral module initialized.':'د HEWAD څو کچیز ریفرل ماډیول فعال شو.'
  });
  Object.assign(fa, {
    'Country':'کشور','Invited User':'کاربر دعوت‌شده','Send':'ارسال','HEWAD COIN · CONTROL CENTER':'HEWAD COIN · مرکز کنترل',
    'English':'انگلیسی','LOGIN TO YOUR ACCOUNT':'وارد حساب خود شوید','CONTINUE WITH GOOGLE':'ادامه با گوگل',
    '0 HDC':'۰ HDC','0 AFN':'۰ AFN','STAKING':'استیکینگ','GIFT':'هدیه','MINING':'استخراج','AMBASSADOR':'سفیر','REFERRAL':'معرفی',
    'Hewad Coin:':'HEWAD COIN:','USD:':'دالر:','AFN:':'افغانی:','← Home':'← خانه',
    'HEWAD COIN · MEMBER CARE':'HEWAD COIN · پشتیبانی اعضا','HEWAD COIN · Member Care':'HEWAD COIN · پشتیبانی اعضا',
    'GOLD MEMBER':'عضو طلایی','Telegram Link':'پیوند تلگرام','Not Connected':'متصل نیست','Change':'تغییر',
    'ABOUT':'درباره','About Hewad Coin':'درباره HEWAD COIN','Terms & Conditions':'شرایط و ضوابط','Contact Us':'تماس با ما',
    'ACCOUNT':'حساب','Logout':'خروج','Manage your platform':'پلتفرم خود را مدیریت کنید',
    'More management tools can be added here.':'ابزارهای مدیریتی بیشتر می‌توانند در اینجا اضافه شوند.',
    'New KYC requests, KYC status updates, withdrawal requests and other system alerts will appear here after notifications are connected.':'درخواست‌های جدید KYC، به‌روزرسانی وضعیت KYC، درخواست‌های برداشت و هشدارهای دیگر پس از اتصال اعلان‌ها در اینجا نمایش داده می‌شوند.',
    'Manage Website Support messages and Telegram contact details.':'پیام‌های پشتیبانی وب‌سایت و جزئیات تماس تلگرام را مدیریت کنید.',
    'Choose a username or phone number for members to contact.':'یک نام کاربری یا شماره تلفن برای تماس اعضا انتخاب کنید.',
    'View member conversations by date and reply with text, photos or voice.':'گفتگوهای اعضا را بر اساس تاریخ ببینید و با متن، عکس یا صدا پاسخ دهید.',
    'Set the official email address members can contact.':'نشانی ایمیل رسمی را که اعضا می‌توانند با آن تماس بگیرند تنظیم کنید.',
    '‹ Support':'‹ پشتیبانی','Support Inbox':'صندوق پشتیبانی','All statuses':'همه وضعیت‌ها','Replied':'پاسخ داده شد',
    'Select a conversation to read and reply.':'برای خواندن و پاسخ دادن یک گفتگو انتخاب کنید.',
    '📋 Copy all':'📋 کپی همه','🔒 Close':'🔒 بستن','↻ Reopen':'↻ بازگشایی','🗑️ Delete conversation':'🗑️ حذف گفتگو',
    '🎙 Record voice':'🎙 ضبط صدا','Set the official email address. Members will open their email app directly to contact this address.':'نشانی ایمیل رسمی را تنظیم کنید. اعضا برای تماس با این نشانی، برنامه ایمیل خود را مستقیماً باز می‌کنند.',
    'Official Support Email':'ایمیل رسمی پشتیبانی','Save Support Email':'ذخیره ایمیل پشتیبانی','Telegram contact type':'نوع تماس تلگرام',
    'Telegram Username':'نام کاربری تلگرام','Telegram Mobile Number':'شماره موبایل تلگرام','Save Telegram Contact':'ذخیره تماس تلگرام',
    'Only the Telegram username or mobile number is stored here. Telegram conversations are not displayed in the admin panel.':'در اینجا فقط نام کاربری یا شماره موبایل تلگرام ذخیره می‌شود. گفتگوهای تلگرام در پنل مدیریت نمایش داده نمی‌شوند.',
    'IDENTITY VERIFICATION':'تأیید هویت','Complete all steps to request your member card.':'برای درخواست کارت عضویت، تمام مراحل را تکمیل کنید.',
    'STEP 1 — PERSONAL DETAILS':'مرحله ۱ — اطلاعات شخصی','STEP 2 — IDENTITY DETAILS':'مرحله ۲ — اطلاعات هویتی',
    'Pakistan':'پاکستان','India':'هند','Other':'سایر','Province / State':'ولایت / ایالت','Select Province':'انتخاب ولایت',
    'National ID Number (Tazkira)':'شماره تذکره','Date of Birth':'تاریخ تولد','STEP 3 — DOCUMENT VERIFICATION':'مرحله ۳ — تأیید اسناد',
    'National ID — Front Side':'روی تذکره','National ID — Back Side':'پشت تذکره','Upload Your Selfie':'عکس سلفی خود را بارگذاری کنید',
    'Your request will remain Pending until an administrator reviews it.':'درخواست شما تا زمان بررسی مدیر در حالت انتظار باقی می‌ماند.',
    'SUBMIT KYC':'ارسال درخواست KYC','Light / Dark':'روشن / تاریک',
    'No conversations yet.':'هنوز گفتگویی وجود ندارد.','Start the conversation by sending a message.':'با ارسال پیام گفتگو را آغاز کنید.',
    'Support email has not been configured yet.':'ایمیل پشتیبانی هنوز تنظیم نشده است.','Telegram support has not been configured yet.':'پشتیبانی تلگرام هنوز تنظیم نشده است.',
    'Contact Human Support':'تماس با پشتیبانی انسانی','Chat History':'تاریخچه گفتگو','＋ New Conversation':'＋ گفتگوی جدید',
    'Write your message…':'پیام خود را بنویسید…','Write your reply…':'پاسخ خود را بنویسید…','Attach image':'پیوست تصویر',
    'Image attachment':'پیوست تصویر','Delete this conversation permanently?':'این گفتگو برای همیشه حذف شود؟',
    'Delete this message?':'این پیام حذف شود؟','No support conversations yet.':'هنوز گفتگوی پشتیبانی وجود ندارد.',
    'No support requests found.':'درخواست پشتیبانی یافت نشد.','Support email saved.':'ایمیل پشتیبانی ذخیره شد.',
    'Telegram contact saved.':'اطلاعات تماس تلگرام ذخیره شد.','Message sent.':'پیام ارسال شد.',
    'Only JPG, PNG, or WEBP images up to 5 MB are allowed.':'فقط تصاویر JPG، PNG یا WEBP تا ۵ مگابایت مجاز است.',
    'Please sign in to use Support.':'برای استفاده از پشتیبانی وارد حساب شوید.',
    'Something went wrong. Please try again.':'مشکلی پیش آمد. لطفاً دوباره تلاش کنید.',
    'AI Support is temporarily unavailable. Please try again later.':'پشتیبانی هوش مصنوعی موقتاً در دسترس نیست. بعداً دوباره تلاش کنید.',
    'Start a new conversation':'گفتگوی جدید را آغاز کنید','Choose image':'انتخاب تصویر','Account ID':'شناسه حساب',
    'Last activity':'آخرین فعالیت','Delete conversation':'حذف گفتگو','Close conversation':'بستن گفتگو',
    'Reopen conversation':'بازگشایی گفتگو','Mobile number':'شماره موبایل','You do not have permission to manage support.':'شما اجازه مدیریت پشتیبانی را ندارید.',
    'Record voice':'ضبط صدا','Stop recording':'توقف ضبط','Attach photo / audio':'پیوست عکس / صدا',
    'Voice message':'پیام صوتی','Remove attachment':'حذف پیوست','Photo up to 5 MB · Voice up to 15 MB':'عکس تا ۵ مگابایت · صدا تا ۱۵ مگابایت',
    'Use JPG, PNG or WEBP up to 5 MB, or audio up to 15 MB.':'از تصویر JPG، PNG یا WEBP تا ۵ مگابایت یا فایل صوتی تا ۱۵ مگابایت استفاده کنید.',
    'Microphone access is unavailable. Allow microphone access and use the secure website.':'دسترسی به میکروفون ممکن نیست. اجازه دسترسی بدهید و از وب‌سایت امن استفاده کنید.',
    'Voice recording is not supported by this browser.':'این مرورگر از ضبط صدا پشتیبانی نمی‌کند.',
    'Enter a valid email address.':'نشانی ایمیل معتبر وارد کنید.','Enter a valid Telegram username.':'نام کاربری معتبر تلگرام وارد کنید.',
    'Enter a valid phone number with country code.':'شماره تلفن معتبر همراه با کد کشور وارد کنید.',
    'HEWAD COIN (HDC)':'HEWAD COIN (HDC)','Rate unavailable':'نرخ در دسترس نیست','Could not load fee settings.':'تنظیمات کارمزد بارگذاری نشد.',
    'Please sign in to use Convert.':'برای استفاده از تبدیل وارد حساب شوید.','Unable to load wallet.':'بارگذاری کیف پول ممکن نشد.',
    'Enter an amount greater than zero.':'مقداری بیشتر از صفر وارد کنید.','Insufficient available':'موجودی کافی نیست',
    'The exchange rate is not configured.':'نرخ تبدیل تنظیم نشده است.','Conversion could not be completed.':'تبدیل تکمیل نشد.',
    'Conversion failed. No balance was changed.':'تبدیل ناموفق بود. هیچ موجودی تغییر نکرد.',
    'HEWAD Change Password: Supabase client is unavailable.':'تغییر رمز HEWAD: اتصال Supabase در دسترس نیست.',
    'CHANGE PASSWORD':'تغییر رمز عبور','Enter the email address registered to your HEWAD COIN account. We will send a six-digit verification code.':'نشانی ایمیل ثبت‌شده در حساب HEWAD COIN خود را وارد کنید. یک کد تأیید شش‌رقمی ارسال می‌کنیم.',
    'Enter your email address':'نشانی ایمیل خود را وارد کنید',
    'HEWAD AI — drag to move between screen corners':'HEWAD AI — برای جابه‌جایی بین گوشه‌های صفحه بکشید',
    'HEWAD AI assistant':'دستیار HEWAD AI','HEWAD COIN AI ASSISTANT':'دستیار هوشمند HEWAD COIN',
    'Website guidance · No actions executed':'راهنمای وب‌سایت · هیچ عملیاتی اجرا نمی‌شود','Close assistant':'بستن دستیار',
    'Attach a screenshot or image':'پیوست تصویر صفحه یا عکس','Ask about your HEWAD COIN account…':'درباره حساب HEWAD COIN خود بپرسید…',
    'The assistant only explains and guides. You must complete all actions yourself on the website.':'دستیار فقط توضیح و راهنمایی می‌کند. باید تمام عملیات را خودتان در وب‌سایت انجام دهید.',
    'Image could not be read':'خواندن تصویر ممکن نشد','Please analyze this image and help me understand it.':'لطفاً این تصویر را بررسی کنید و در درک آن به من کمک کنید.',
    'AI request failed':'درخواست هوش مصنوعی ناموفق بود','[Image attached]':'[تصویر پیوست شد]',
    'Failed to fetch':'دریافت اطلاعات ناموفق بود','HEWAD web AI request failed':'درخواست هوش مصنوعی وب HEWAD ناموفق بود',
    'Referral Leaders':'سرگروه‌های معرفی','Search and view complete leader profiles and referral performance':'جستجو و مشاهده پروفایل کامل سرگروه‌ها و عملکرد معرفی',
    'Blocked Leaders':'سرگروه‌های مسدود','View blocked leaders and restore their referral status':'مشاهده سرگروه‌های مسدود و بازگرداندن وضعیت معرفی آن‌ها',
    'Level & Commission Control':'کنترل سطح و کمیسیون','Edit level percentages, ON/OFF status and add new levels':'ویرایش درصد سطوح، وضعیت روشن/خاموش و افزودن سطوح جدید',
    'All Statistics':'همه آمار','Review total referral activity and commission statistics':'بررسی کل فعالیت معرفی و آمار کمیسیون',
    'Referral Settings':'تنظیمات معرفی','Manage the global referral program settings':'مدیریت تنظیمات عمومی برنامه معرفی',
    'All referral controls in one secure admin area.':'تمام کنترل‌های معرفی در یک بخش امن مدیریت.',
    'Admin-only referral controls and reports.':'کنترل‌ها و گزارش‌های معرفی ویژه مدیر.',
    '👤 Name':'👤 نام','🪪 ID Number / Tazkira':'🪪 شماره شناسه / تذکره','💳 Card Number':'💳 شماره کارت',
    '✉️ Email Address':'✉️ نشانی ایمیل','📞 Phone Number':'📞 شماره تلفن','🔗 Referral Code':'🔗 کد معرفی',
    '👑 Referral Leaders':'👑 سرگروه‌های معرفی',
    'Search by one selected identifier. First choose the type, then enter its value in the separate search row.':'بر اساس یک شناسه انتخاب‌شده جستجو کنید. ابتدا نوع را انتخاب کنید و سپس مقدار آن را در ردیف جداگانه وارد کنید.',
    '⛔ Blocked':'⛔ مسدود','🟢 Active':'🟢 فعال',
    'Blocked referral leaders, their invite totals, unpaid commission and full payment history.':'سرگروه‌های معرفی مسدود، تعداد دعوت‌ها، کمیسیون پرداخت‌نشده و تاریخچه کامل پرداخت‌ها.',
    'Leader Commission History':'تاریخچه کمیسیون سرگروه','Complete commission payment history for this referral leader.':'تاریخچه کامل پرداخت کمیسیون این سرگروه معرفی.',
    'Verification Number':'شماره تأیید','Registration Date':'تاریخ ثبت','Card Created Date':'تاریخ ایجاد کارت',
    'HDC Wallet Balance':'موجودی کیف پول HDC','USD Wallet Balance':'موجودی کیف پول USD','AFN Wallet Balance':'موجودی کیف پول AFN',
    'Unblock Leader':'رفع مسدودی سرگروه','Block Leader':'مسدود کردن سرگروه','Referral Leader Details':'جزئیات سرگروه معرفی',
    'Complete profile information and referral performance in separate sections.':'اطلاعات کامل پروفایل و عملکرد معرفی در بخش‌های جداگانه.',
    'Level Control':'کنترل سطح','Global controls for the referral program. Existing records and history are preserved.':'کنترل‌های عمومی برنامه معرفی. سوابق و تاریخچه موجود حفظ می‌شوند.',
    'Edit the percentage and ON/OFF switch for each level. Add the next level automatically.':'درصد و کلید روشن/خاموش هر سطح را ویرایش کنید. سطح بعدی به‌صورت خودکار افزوده می‌شود.',
    'Referral activity and HDC commissions by selected period.':'فعالیت معرفی و کمیسیون‌های HDC بر اساس دوره انتخاب‌شده.',
    'Every completed referral reward payment recorded in HDC.':'تمام پرداخت‌های تکمیل‌شده پاداش معرفی که در HDC ثبت شده‌اند.',
    'All accounts with a referral code are listed here, including users who have not invited anyone yet.':'تمام حساب‌های دارای کد معرفی در اینجا فهرست می‌شوند، حتی کاربرانی که هنوز کسی را دعوت نکرده‌اند.',
    'No inviter':'دعوت‌کننده ندارد','Leader unblocked.':'مسدودی سرگروه برداشته شد.',
    'Blocked by administrator':'توسط مدیر مسدود شده','Leader referral earnings updated.':'درآمد معرفی سرگروه به‌روزرسانی شد.',
    'Commission Level':'سطح کمیسیون','Enter a commission percentage from 0 to 100.':'درصد کمیسیون را بین ۰ تا ۱۰۰ وارد کنید.',
    'Referral program status saved.':'وضعیت برنامه معرفی ذخیره شد.','Enter a whole number from 1 to 360 days.':'یک عدد کامل بین ۱ تا ۳۶۰ روز وارد کنید.',
    'Commission settings saved.':'تنظیمات کمیسیون ذخیره شد.','Message sent to leader.':'پیام برای سرگروه ارسال شد.',
    'HEWAD multi-level Referral module initialized.':'ماژول چندسطحی معرفی HEWAD راه‌اندازی شد.'
  });
  Object.assign(ar, {
    'Country':'الدولة','Invited User':'المستخدم المدعو','Send':'إرسال','HEWAD COIN · CONTROL CENTER':'HEWAD COIN · مركز التحكم',
    'English':'الإنجليزية','LOGIN TO YOUR ACCOUNT':'تسجيل الدخول إلى حسابك','CONTINUE WITH GOOGLE':'المتابعة باستخدام Google',
    '0 HDC':'٠ HDC','0 AFN':'٠ AFN','STAKING':'التخزين','GIFT':'هدية','MINING':'التعدين','AMBASSADOR':'السفير','REFERRAL':'الإحالة',
    'Hewad Coin:':'HEWAD COIN:','USD:':'الدولار:','AFN:':'الأفغاني:','← Home':'← الرئيسية',
    'HEWAD COIN · MEMBER CARE':'HEWAD COIN · رعاية الأعضاء','HEWAD COIN · Member Care':'HEWAD COIN · رعاية الأعضاء',
    'GOLD MEMBER':'عضو ذهبي','Telegram Link':'رابط تيليجرام','Not Connected':'غير متصل','Change':'تغيير',
    'ABOUT':'حول','About Hewad Coin':'حول HEWAD COIN','Terms & Conditions':'الشروط والأحكام','Contact Us':'اتصل بنا',
    'ACCOUNT':'الحساب','Logout':'تسجيل الخروج','Manage your platform':'إدارة منصتك',
    'More management tools can be added here.':'يمكن إضافة المزيد من أدوات الإدارة هنا.',
    'New KYC requests, KYC status updates, withdrawal requests and other system alerts will appear here after notifications are connected.':'ستظهر طلبات KYC الجديدة وتحديثات الحالة وطلبات السحب وتنبيهات النظام الأخرى هنا بعد ربط الإشعارات.',
    'Manage Website Support messages and Telegram contact details.':'إدارة رسائل دعم الموقع وتفاصيل الاتصال بتيليجرام.',
    'Choose a username or phone number for members to contact.':'اختر اسم مستخدم أو رقم هاتف ليتواصل الأعضاء من خلاله.',
    'View member conversations by date and reply with text, photos or voice.':'اعرض محادثات الأعضاء حسب التاريخ ورد بالنصوص أو الصور أو الصوت.',
    'Set the official email address members can contact.':'حدد عنوان البريد الإلكتروني الرسمي الذي يمكن للأعضاء التواصل معه.',
    '‹ Support':'‹ الدعم','Support Inbox':'صندوق الدعم','All statuses':'جميع الحالات','Replied':'تم الرد',
    'Select a conversation to read and reply.':'اختر محادثة لقراءتها والرد عليها.',
    '📋 Copy all':'📋 نسخ الكل','🔒 Close':'🔒 إغلاق','↻ Reopen':'↻ إعادة الفتح','🗑️ Delete conversation':'🗑️ حذف المحادثة',
    '🎙 Record voice':'🎙 تسجيل صوت','Set the official email address. Members will open their email app directly to contact this address.':'حدد عنوان البريد الإلكتروني الرسمي. سيفتح الأعضاء تطبيق البريد مباشرة للتواصل مع هذا العنوان.',
    'Official Support Email':'البريد الإلكتروني الرسمي للدعم','Save Support Email':'حفظ بريد الدعم','Telegram contact type':'نوع جهة اتصال تيليجرام',
    'Telegram Username':'اسم مستخدم تيليجرام','Telegram Mobile Number':'رقم هاتف تيليجرام','Save Telegram Contact':'حفظ جهة اتصال تيليجرام',
    'Only the Telegram username or mobile number is stored here. Telegram conversations are not displayed in the admin panel.':'يتم تخزين اسم مستخدم تيليجرام أو رقم الهاتف فقط هنا. ولا تُعرض محادثات تيليجرام في لوحة الإدارة.',
    'IDENTITY VERIFICATION':'التحقق من الهوية','Complete all steps to request your member card.':'أكمل جميع الخطوات لطلب بطاقة العضوية.',
    'STEP 1 — PERSONAL DETAILS':'الخطوة ١ — البيانات الشخصية','STEP 2 — IDENTITY DETAILS':'الخطوة ٢ — بيانات الهوية',
    'Pakistan':'باكستان','India':'الهند','Other':'أخرى','Province / State':'المقاطعة / الولاية','Select Province':'اختر المقاطعة',
    'National ID Number (Tazkira)':'رقم الهوية الوطنية (التذكرة)','Date of Birth':'تاريخ الميلاد',
    'STEP 3 — DOCUMENT VERIFICATION':'الخطوة ٣ — التحقق من المستندات','National ID — Front Side':'الوجه الأمامي للهوية',
    'National ID — Back Side':'الوجه الخلفي للهوية','Upload Your Selfie':'ارفع صورتك الشخصية',
    'Your request will remain Pending until an administrator reviews it.':'سيظل طلبك قيد الانتظار حتى يراجعه المسؤول.',
    'SUBMIT KYC':'إرسال طلب KYC','Light / Dark':'فاتح / داكن',
    'No conversations yet.':'لا توجد محادثات بعد.','Start the conversation by sending a message.':'ابدأ المحادثة بإرسال رسالة.',
    'Support email has not been configured yet.':'لم يتم إعداد بريد الدعم بعد.','Telegram support has not been configured yet.':'لم يتم إعداد دعم تيليجرام بعد.',
    'Contact Human Support':'الاتصال بالدعم البشري','Chat History':'سجل المحادثات','＋ New Conversation':'＋ محادثة جديدة',
    'Write your message…':'اكتب رسالتك…','Write your reply…':'اكتب ردك…','Attach image':'إرفاق صورة',
    'Image attachment':'مرفق صورة','Delete this conversation permanently?':'هل تريد حذف هذه المحادثة نهائياً؟',
    'Delete this message?':'هل تريد حذف هذه الرسالة؟','No support conversations yet.':'لا توجد محادثات دعم بعد.',
    'No support requests found.':'لم يتم العثور على طلبات دعم.','Support email saved.':'تم حفظ بريد الدعم.',
    'Telegram contact saved.':'تم حفظ جهة اتصال تيليجرام.','Message sent.':'تم إرسال الرسالة.',
    'Only JPG, PNG, or WEBP images up to 5 MB are allowed.':'يُسمح فقط بصور JPG أو PNG أو WEBP حتى ٥ ميغابايت.',
    'Please sign in to use Support.':'يرجى تسجيل الدخول لاستخدام الدعم.',
    'Something went wrong. Please try again.':'حدث خطأ ما. يرجى المحاولة مرة أخرى.',
    'AI Support is temporarily unavailable. Please try again later.':'دعم الذكاء الاصطناعي غير متاح مؤقتاً. يرجى المحاولة لاحقاً.',
    'Start a new conversation':'ابدأ محادثة جديدة','Choose image':'اختر صورة','Account ID':'معرف الحساب',
    'Last activity':'آخر نشاط','Delete conversation':'حذف المحادثة','Close conversation':'إغلاق المحادثة',
    'Reopen conversation':'إعادة فتح المحادثة','Mobile number':'رقم الهاتف','You do not have permission to manage support.':'ليس لديك إذن لإدارة الدعم.',
    'Record voice':'تسجيل صوت','Stop recording':'إيقاف التسجيل','Attach photo / audio':'إرفاق صورة / صوت',
    'Voice message':'رسالة صوتية','Remove attachment':'إزالة المرفق','Photo up to 5 MB · Voice up to 15 MB':'صورة حتى ٥ ميغابايت · صوت حتى ١٥ ميغابايت',
    'Use JPG, PNG or WEBP up to 5 MB, or audio up to 15 MB.':'استخدم صورة JPG أو PNG أو WEBP حتى ٥ ميغابايت أو صوتاً حتى ١٥ ميغابايت.',
    'Microphone access is unavailable. Allow microphone access and use the secure website.':'الوصول إلى الميكروفون غير متاح. اسمح بالوصول إلى الميكروفون واستخدم الموقع الآمن.',
    'Voice recording is not supported by this browser.':'هذا المتصفح لا يدعم تسجيل الصوت.',
    'Enter a valid email address.':'أدخل عنوان بريد إلكتروني صالحاً.','Enter a valid Telegram username.':'أدخل اسم مستخدم تيليجرام صالحاً.',
    'Enter a valid phone number with country code.':'أدخل رقم هاتف صالحاً مع رمز الدولة.',
    'HEWAD COIN (HDC)':'HEWAD COIN (HDC)','Rate unavailable':'السعر غير متاح','Could not load fee settings.':'تعذر تحميل إعدادات الرسوم.',
    'Please sign in to use Convert.':'يرجى تسجيل الدخول لاستخدام التحويل.','Unable to load wallet.':'تعذر تحميل المحفظة.',
    'Enter an amount greater than zero.':'أدخل مبلغاً أكبر من الصفر.','Insufficient available':'الرصيد المتاح غير كافٍ',
    'The exchange rate is not configured.':'لم يتم إعداد سعر الصرف.','Conversion could not be completed.':'تعذر إكمال التحويل.',
    'Conversion failed. No balance was changed.':'فشل التحويل. لم يتغير أي رصيد.',
    'HEWAD Change Password: Supabase client is unavailable.':'تغيير كلمة مرور HEWAD: اتصال Supabase غير متاح.',
    'CHANGE PASSWORD':'تغيير كلمة المرور','Enter the email address registered to your HEWAD COIN account. We will send a six-digit verification code.':'أدخل عنوان البريد الإلكتروني المسجل في حساب HEWAD COIN. سنرسل رمز تحقق مكوناً من ستة أرقام.',
    'Enter your email address':'أدخل عنوان بريدك الإلكتروني',
    'HEWAD AI — drag to move between screen corners':'HEWAD AI — اسحب لنقله بين زوايا الشاشة',
    'HEWAD AI assistant':'مساعد HEWAD AI','HEWAD COIN AI ASSISTANT':'مساعد HEWAD COIN الذكي',
    'Website guidance · No actions executed':'إرشادات الموقع · لم يتم تنفيذ أي إجراءات','Close assistant':'إغلاق المساعد',
    'Attach a screenshot or image':'أرفق لقطة شاشة أو صورة','Ask about your HEWAD COIN account…':'اسأل عن حساب HEWAD COIN الخاص بك…',
    'The assistant only explains and guides. You must complete all actions yourself on the website.':'المساعد يشرح ويرشد فقط. يجب عليك تنفيذ جميع الإجراءات بنفسك على الموقع.',
    'Image could not be read':'تعذرت قراءة الصورة','Please analyze this image and help me understand it.':'يرجى تحليل هذه الصورة ومساعدتي على فهمها.',
    'AI request failed':'فشل طلب الذكاء الاصطناعي','[Image attached]':'[تم إرفاق الصورة]',
    'Failed to fetch':'فشل جلب البيانات','HEWAD web AI request failed':'فشل طلب الذكاء الاصطناعي عبر الويب HEWAD',
    'Referral Leaders':'قادة الإحالة','Search and view complete leader profiles and referral performance':'ابحث واعرض ملفات القادة الكاملة وأداء الإحالة',
    'Blocked Leaders':'القادة المحظورون','View blocked leaders and restore their referral status':'اعرض القادة المحظورين واستعد حالة الإحالة الخاصة بهم',
    'Level & Commission Control':'التحكم في المستوى والعمولة','Edit level percentages, ON/OFF status and add new levels':'عدّل نسب المستويات وحالة التشغيل/الإيقاف وأضف مستويات جديدة',
    'All Statistics':'جميع الإحصائيات','Review total referral activity and commission statistics':'راجع إجمالي نشاط الإحالة وإحصائيات العمولة',
    'Referral Settings':'إعدادات الإحالة','Manage the global referral program settings':'إدارة الإعدادات العامة لبرنامج الإحالة',
    'All referral controls in one secure admin area.':'جميع أدوات التحكم في الإحالة ضمن منطقة إدارة آمنة واحدة.',
    'Admin-only referral controls and reports.':'أدوات التحكم وتقارير الإحالة الخاصة بالمسؤول فقط.',
    '👤 Name':'👤 الاسم','🪪 ID Number / Tazkira':'🪪 رقم الهوية / التذكرة','💳 Card Number':'💳 رقم البطاقة',
    '✉️ Email Address':'✉️ عنوان البريد الإلكتروني','📞 Phone Number':'📞 رقم الهاتف','🔗 Referral Code':'🔗 رمز الإحالة',
    '👑 Referral Leaders':'👑 قادة الإحالة',
    'Search by one selected identifier. First choose the type, then enter its value in the separate search row.':'ابحث باستخدام معرّف واحد محدد. اختر النوع أولاً ثم أدخل قيمته في صف البحث المنفصل.',
    '⛔ Blocked':'⛔ محظور','🟢 Active':'🟢 نشط',
    'Blocked referral leaders, their invite totals, unpaid commission and full payment history.':'قادة الإحالة المحظورون وإجمالي دعواتهم والعمولات غير المدفوعة وسجل المدفوعات الكامل.',
    'Leader Commission History':'سجل عمولات القائد','Complete commission payment history for this referral leader.':'سجل كامل لمدفوعات عمولات قائد الإحالة هذا.',
    'Verification Number':'رقم التحقق','Registration Date':'تاريخ التسجيل','Card Created Date':'تاريخ إنشاء البطاقة',
    'HDC Wallet Balance':'رصيد محفظة HDC','USD Wallet Balance':'رصيد محفظة USD','AFN Wallet Balance':'رصيد محفظة AFN',
    'Unblock Leader':'إلغاء حظر القائد','Block Leader':'حظر القائد','Referral Leader Details':'تفاصيل قائد الإحالة',
    'Complete profile information and referral performance in separate sections.':'معلومات الملف الشخصي الكاملة وأداء الإحالة في أقسام منفصلة.',
    'Level Control':'التحكم في المستوى','Global controls for the referral program. Existing records and history are preserved.':'عناصر التحكم العامة لبرنامج الإحالة. يتم الاحتفاظ بالسجلات والسجل الحاليين.',
    'Edit the percentage and ON/OFF switch for each level. Add the next level automatically.':'عدّل النسبة ومفتاح التشغيل/الإيقاف لكل مستوى. أضف المستوى التالي تلقائياً.',
    'Referral activity and HDC commissions by selected period.':'نشاط الإحالة وعمولات HDC حسب الفترة المحددة.',
    'Every completed referral reward payment recorded in HDC.':'كل دفعة مكافأة إحالة مكتملة مسجلة بعملة HDC.',
    'All accounts with a referral code are listed here, including users who have not invited anyone yet.':'تُدرج هنا جميع الحسابات التي لديها رمز إحالة، بما في ذلك المستخدمون الذين لم يدعوا أحداً بعد.',
    'No inviter':'لا يوجد داعٍ','Leader unblocked.':'تم إلغاء حظر القائد.',
    'Blocked by administrator':'محظور من قبل المسؤول','Leader referral earnings updated.':'تم تحديث أرباح إحالة القائد.',
    'Commission Level':'مستوى العمولة','Enter a commission percentage from 0 to 100.':'أدخل نسبة عمولة من ٠ إلى ١٠٠.',
    'Referral program status saved.':'تم حفظ حالة برنامج الإحالة.','Enter a whole number from 1 to 360 days.':'أدخل عدداً صحيحاً من ١ إلى ٣٦٠ يوماً.',
    'Commission settings saved.':'تم حفظ إعدادات العمولة.','Message sent to leader.':'تم إرسال الرسالة إلى القائد.',
    'HEWAD multi-level Referral module initialized.':'تم تشغيل وحدة الإحالة متعددة المستويات في HEWAD.'
  });

  Object.assign(ps, {
    'Chat History':'د خبرو تاریخچه','＋ New Conversation':'＋ نوې خبرې','Write your message…':'خپل پیغام ولیکئ…',
    'No conversations yet.':'تر اوسه خبرې نشته.','Start the conversation by sending a message.':'د پیغام په لېږلو خبرې پیل کړئ.',
    'Support email has not been configured yet.':'د ملاتړ ایمیل لا نه دی تنظیم شوی.','Telegram support has not been configured yet.':'د ټیلیګرام ملاتړ لا نه دی تنظیم شوی.',
    'Contact Human Support':'له انساني ملاتړ سره اړیکه','Telegram contact type':'د ټیلیګرام د اړیکې ډول','Telegram Mobile Number':'د ټیلیګرام موبایل شمېره',
    'Search conversations…':'خبرې ولټوئ…','All statuses':'ټول حالتونه','Write your reply…':'خپل ځواب ولیکئ…',
    'Attach image':'انځور ونښلوئ','Image attachment':'د انځور ضمیمه','Delete this conversation permanently?':'دا خبرې د تل لپاره ړنګې کړئ؟',
    'Delete this message?':'دا پیغام ړنګ کړئ؟','No support conversations yet.':'تر اوسه د ملاتړ خبرې نشته.',
    'No support requests found.':'د ملاتړ غوښتنې ونه موندل شوې.','Support email saved.':'د ملاتړ ایمیل ثبت شو.',
    'Telegram contact saved.':'د ټیلیګرام اړیکه ثبت شوه.','Message sent.':'پیغام ولېږل شو.',
    'HEWAD COIN Support':'د HEWAD COIN ملاتړ','HEWAD COIN AI':'د HEWAD COIN ځیرک مرستیال',
    'Choose image':'انځور وټاکئ','Support Inbox':'د ملاتړ صندوق','Account ID':'د حساب پېژندشمېره',
    'Last activity':'وروستی فعالیت','Delete conversation':'خبرې ړنګول','Close conversation':'خبرې بندول',
    'Reopen conversation':'خبرې بیا پرانیستل','You do not have permission to manage support.':'تاسو د ملاتړ د مدیریت اجازه نه لرئ.',
    'Contact the official HEWAD COIN Telegram support.':'د HEWAD COIN له رسمي ټیلیګرام ملاتړ سره اړیکه ونیسئ.',
    'Send a message to our official support email.':'زموږ رسمي ملاتړ ایمیل ته پیغام ولېږئ.',
    'Get quick answers from the HEWAD COIN AI assistant.':'د HEWAD COIN له ځیرک مرستیال څخه چټک ځوابونه ترلاسه کړئ.',
    'Chat directly with the HEWAD COIN support team.':'د HEWAD COIN له ملاتړ ډلې سره مستقیمې خبرې وکړئ.',
    'Only JPG, PNG, or WEBP images up to 5 MB are allowed.':'یوازې JPG، PNG یا WEBP انځورونه تر ۵ MB پورې منل کېږي.',
    'Please sign in to use Support.':'د ملاتړ کارولو لپاره خپل حساب ته ننوځئ.',
    'Something went wrong. Please try again.':'یوه ستونزه رامنځته شوه. مهرباني وکړئ بیا هڅه وکړئ.',
    'AI Support is temporarily unavailable. Please try again later.':'د AI ملاتړ لنډمهاله کار نه کوي. وروسته بیا هڅه وکړئ.',
    'Voice recording is not supported by this browser.':'دا براوزر د غږ ثبتولو ملاتړ نه کوي.',
    'Microphone access is unavailable. Allow microphone access and use the secure website.':'مایکروفون ته لاسرسی نشته. د مایکروفون اجازه ورکړئ او خوندي وېبپاڼه وکاروئ.',
    'Search and view complete leader profiles and referral performance':'د مشرانو بشپړ پروفایلونه او د ریفرل فعالیت ولټوئ او وګورئ',
    'View blocked leaders and restore their referral status':'بند شوي مشران وګورئ او د ریفرل حالت یې بېرته فعال کړئ',
    'Edit level percentages, ON/OFF status and add new levels':'د کچو سلنې او ON/OFF حالت بدل او نوې کچې زیاتې کړئ',
    'Review total referral activity and commission statistics':'د ریفرل ټول فعالیت او د کمېشن احصائیې وګورئ',
    'Search by one selected identifier. First choose the type, then enter its value in the separate search row.':'د یوه ټاکل شوي پېژندونکي له مخې لټون وکړئ. لومړی ډول وټاکئ، بیا یې ارزښت په جلا برخه کې ولیکئ.',
    'Registration Date':'د ثبت نېټه','USD Wallet Balance':'د USD والټ بیلانس','AFN Wallet Balance':'د AFN والټ بیلانس',
    'Block Leader':'مشر بند کړئ','Global controls for the referral program. Existing records and history are preserved.':'د ریفرل پروګرام عمومي کنټرولونه. موجود ریکارډونه او تاریخچه ساتل کېږي.',
    'Referral link copied.':'د ریفرل لینک کاپي شو.','Leader referral earnings updated.':'د مشر د ریفرل عاید تازه شو.',
    'Enter a commission percentage from 0 to 100.':'د کمېشن سلنه له ۰ څخه تر ۱۰۰ پورې ولیکئ.',
    'Enter a whole number from 1 to 360 days.':'له ۱ څخه تر ۳۶۰ ورځو پورې بشپړه شمېره ولیکئ.',
    'United Arab Emirates':'متحده عربي امارات','Saudi Arabia':'سعودي عربستان','Turkey':'ترکیه','United States':'متحده ایالات',
    'United Kingdom':'بریتانیا','Canada':'کاناډا','Australia':'استرالیا','Germany':'جرمني','France':'فرانسه','China':'چین',
    'Russia':'روسیه','Qatar':'قطر','Kuwait':'کویټ','Oman':'عمان','Bahrain':'بحرین','Malaysia':'مالیزیا',
    'Indonesia':'اندونیزیا','Bangladesh':'بنګله‌دېش','Nepal':'نېپال','Iran':'ایران',
    'Badakhshan':'بدخشان','Badghis':'بادغیس','Baghlan':'بغلان','Balkh':'بلخ','Bamyan':'بامیان','Daykundi':'دایکندي',
    'Farah':'فراه','Faryab':'فاریاب','Ghazni':'غزني','Ghor':'غور','Helmand':'هلمند','Herat':'هرات',
    'Jowzjan':'جوزجان','Kabul':'کابل','Kandahar':'کندهار','Kapisa':'کاپیسا','Khost':'خوست','Kunar':'کونړ',
    'Kunduz':'کندز','Laghman':'لغمان','Logar':'لوګر','Nangarhar':'ننګرهار','Nimroz':'نیمروز','Nuristan':'نورستان',
    'Paktia':'پکتیا','Paktika':'پکتیکا','Panjshir':'پنجشېر','Parwan':'پروان','Samangan':'سمنګان',
    'Takhar':'تخار','Uruzgan':'ارزګان','Wardak':'وردګ','Zabul':'زابل'
  });
  Object.assign(fa, {
    'Chat History':'تاریخچه گفتگو','＋ New Conversation':'＋ گفتگوی جدید','Write your message…':'پیام خود را بنویسید…',
    'No conversations yet.':'هنوز گفتگویی وجود ندارد.','Start the conversation by sending a message.':'با ارسال پیام گفتگو را آغاز کنید.',
    'Support email has not been configured yet.':'ایمیل پشتیبانی هنوز تنظیم نشده است.','Telegram support has not been configured yet.':'پشتیبانی تلگرام هنوز تنظیم نشده است.',
    'Contact Human Support':'تماس با پشتیبانی انسانی','Telegram contact type':'نوع تماس تلگرام','Telegram Mobile Number':'شماره موبایل تلگرام',
    'Search conversations…':'جستجوی گفتگوها…','All statuses':'همه وضعیت‌ها','Write your reply…':'پاسخ خود را بنویسید…',
    'Attach image':'پیوست تصویر','Image attachment':'پیوست تصویر','Delete this conversation permanently?':'این گفتگو برای همیشه حذف شود؟',
    'Delete this message?':'این پیام حذف شود؟','No support conversations yet.':'هنوز گفتگوی پشتیبانی وجود ندارد.',
    'No support requests found.':'درخواست پشتیبانی یافت نشد.','Support email saved.':'ایمیل پشتیبانی ذخیره شد.',
    'Telegram contact saved.':'اطلاعات تماس تلگرام ذخیره شد.','Message sent.':'پیام ارسال شد.',
    'HEWAD COIN Support':'پشتیبانی HEWAD COIN','HEWAD COIN AI':'هوش مصنوعی HEWAD COIN',
    'Choose image':'انتخاب تصویر','Account ID':'شناسه حساب','Last activity':'آخرین فعالیت',
    'Delete conversation':'حذف گفتگو','Close conversation':'بستن گفتگو','Reopen conversation':'بازگشایی گفتگو',
    'You do not have permission to manage support.':'شما اجازه مدیریت پشتیبانی را ندارید.',
    'Contact the official HEWAD COIN Telegram support.':'با پشتیبانی رسمی تلگرام HEWAD COIN تماس بگیرید.',
    'Send a message to our official support email.':'به ایمیل رسمی پشتیبانی ما پیام بفرستید.',
    'Get quick answers from the HEWAD COIN AI assistant.':'از دستیار هوشمند HEWAD COIN پاسخ سریع دریافت کنید.',
    'Chat directly with the HEWAD COIN support team.':'مستقیماً با تیم پشتیبانی HEWAD COIN گفتگو کنید.',
    'Only JPG, PNG, or WEBP images up to 5 MB are allowed.':'فقط تصاویر JPG، PNG یا WEBP تا ۵ مگابایت مجاز است.',
    'Please sign in to use Support.':'برای استفاده از پشتیبانی وارد حساب شوید.',
    'Something went wrong. Please try again.':'مشکلی پیش آمد. لطفاً دوباره تلاش کنید.',
    'AI Support is temporarily unavailable. Please try again later.':'پشتیبانی هوش مصنوعی موقتاً در دسترس نیست. بعداً دوباره تلاش کنید.',
    'Voice recording is not supported by this browser.':'این مرورگر از ضبط صدا پشتیبانی نمی‌کند.',
    'Microphone access is unavailable. Allow microphone access and use the secure website.':'دسترسی به میکروفون ممکن نیست. اجازه دسترسی بدهید و از وب‌سایت امن استفاده کنید.',
    'Search and view complete leader profiles and referral performance':'جستجو و مشاهده پروفایل کامل سرگروه‌ها و عملکرد معرفی',
    'View blocked leaders and restore their referral status':'مشاهده سرگروه‌های مسدود و بازگرداندن وضعیت معرفی آن‌ها',
    'Edit level percentages, ON/OFF status and add new levels':'ویرایش درصد سطوح، وضعیت روشن/خاموش و افزودن سطوح جدید',
    'Review total referral activity and commission statistics':'بررسی کل فعالیت معرفی و آمار کمیسیون',
    'Search by one selected identifier. First choose the type, then enter its value in the separate search row.':'بر اساس یک شناسه انتخاب‌شده جستجو کنید. ابتدا نوع را انتخاب کنید و سپس مقدار آن را در ردیف جداگانه وارد کنید.',
    'Registration Date':'تاریخ ثبت','USD Wallet Balance':'موجودی کیف پول USD','AFN Wallet Balance':'موجودی کیف پول AFN',
    'Block Leader':'مسدود کردن سرگروه','Global controls for the referral program. Existing records and history are preserved.':'کنترل‌های عمومی برنامه معرفی. سوابق و تاریخچه موجود حفظ می‌شوند.',
    'Referral link copied.':'پیوند معرفی کپی شد.','Leader referral earnings updated.':'درآمد معرفی سرگروه به‌روزرسانی شد.',
    'Enter a commission percentage from 0 to 100.':'درصد کمیسیون را بین ۰ تا ۱۰۰ وارد کنید.',
    'Enter a whole number from 1 to 360 days.':'یک عدد کامل بین ۱ تا ۳۶۰ روز وارد کنید.',
    'United Arab Emirates':'امارات متحده عربی','Saudi Arabia':'عربستان سعودی','Turkey':'ترکیه','United States':'ایالات متحده',
    'United Kingdom':'بریتانیا','Canada':'کانادا','Australia':'استرالیا','Germany':'آلمان','France':'فرانسه','China':'چین',
    'Russia':'روسیه','Qatar':'قطر','Kuwait':'کویت','Oman':'عمان','Bahrain':'بحرین','Malaysia':'مالزی',
    'Indonesia':'اندونزی','Bangladesh':'بنگلادش','Nepal':'نپال','Iran':'ایران',
    'Badakhshan':'بدخشان','Badghis':'بادغیس','Baghlan':'بغلان','Balkh':'بلخ','Bamyan':'بامیان','Daykundi':'دایکندی',
    'Farah':'فراه','Faryab':'فاریاب','Ghazni':'غزنی','Ghor':'غور','Helmand':'هلمند','Herat':'هرات',
    'Jowzjan':'جوزجان','Kabul':'کابل','Kandahar':'قندهار','Kapisa':'کاپیسا','Khost':'خوست','Kunar':'کنر',
    'Kunduz':'قندوز','Laghman':'لغمان','Logar':'لوگر','Nangarhar':'ننگرهار','Nimroz':'نیمروز','Nuristan':'نورستان',
    'Paktia':'پکتیا','Paktika':'پکتیکا','Panjshir':'پنجشیر','Parwan':'پروان','Samangan':'سمنگان',
    'Takhar':'تخار','Uruzgan':'ارزگان','Wardak':'وردک','Zabul':'زابل'
  });
  Object.assign(ar, {
    'Chat History':'سجل المحادثات','＋ New Conversation':'＋ محادثة جديدة','Write your message…':'اكتب رسالتك…',
    'No conversations yet.':'لا توجد محادثات بعد.','Start the conversation by sending a message.':'ابدأ المحادثة بإرسال رسالة.',
    'Support email has not been configured yet.':'لم يتم إعداد بريد الدعم بعد.','Telegram support has not been configured yet.':'لم يتم إعداد دعم تيليجرام بعد.',
    'Contact Human Support':'الاتصال بالدعم البشري','Telegram contact type':'نوع جهة اتصال تيليجرام','Telegram Mobile Number':'رقم هاتف تيليجرام',
    'Search conversations…':'البحث في المحادثات…','All statuses':'جميع الحالات','Write your reply…':'اكتب ردك…',
    'Attach image':'إرفاق صورة','Image attachment':'مرفق صورة','Delete this conversation permanently?':'هل تريد حذف هذه المحادثة نهائياً؟',
    'Delete this message?':'هل تريد حذف هذه الرسالة؟','No support conversations yet.':'لا توجد محادثات دعم بعد.',
    'No support requests found.':'لم يتم العثور على طلبات دعم.','Support email saved.':'تم حفظ بريد الدعم.',
    'Telegram contact saved.':'تم حفظ جهة اتصال تيليجرام.','Message sent.':'تم إرسال الرسالة.',
    'HEWAD COIN Support':'دعم HEWAD COIN','HEWAD COIN AI':'الذكاء الاصطناعي HEWAD COIN',
    'Choose image':'اختر صورة','Account ID':'معرف الحساب','Last activity':'آخر نشاط',
    'Delete conversation':'حذف المحادثة','Close conversation':'إغلاق المحادثة','Reopen conversation':'إعادة فتح المحادثة',
    'You do not have permission to manage support.':'ليس لديك إذن لإدارة الدعم.',
    'Contact the official HEWAD COIN Telegram support.':'تواصل مع دعم HEWAD COIN الرسمي على تيليجرام.',
    'Send a message to our official support email.':'أرسل رسالة إلى بريد الدعم الرسمي.',
    'Get quick answers from the HEWAD COIN AI assistant.':'احصل على إجابات سريعة من مساعد HEWAD COIN الذكي.',
    'Chat directly with the HEWAD COIN support team.':'تحدث مباشرة مع فريق دعم HEWAD COIN.',
    'Only JPG, PNG, or WEBP images up to 5 MB are allowed.':'يُسمح فقط بصور JPG أو PNG أو WEBP حتى ٥ ميغابايت.',
    'Please sign in to use Support.':'يرجى تسجيل الدخول لاستخدام الدعم.',
    'Something went wrong. Please try again.':'حدث خطأ ما. يرجى المحاولة مرة أخرى.',
    'AI Support is temporarily unavailable. Please try again later.':'دعم الذكاء الاصطناعي غير متاح مؤقتاً. يرجى المحاولة لاحقاً.',
    'Voice recording is not supported by this browser.':'هذا المتصفح لا يدعم تسجيل الصوت.',
    'Microphone access is unavailable. Allow microphone access and use the secure website.':'الوصول إلى الميكروفون غير متاح. اسمح بالوصول إلى الميكروفون واستخدم الموقع الآمن.',
    'Search and view complete leader profiles and referral performance':'ابحث واعرض ملفات القادة الكاملة وأداء الإحالة',
    'View blocked leaders and restore their referral status':'اعرض القادة المحظورين واستعد حالة الإحالة الخاصة بهم',
    'Edit level percentages, ON/OFF status and add new levels':'عدّل نسب المستويات وحالة التشغيل/الإيقاف وأضف مستويات جديدة',
    'Review total referral activity and commission statistics':'راجع إجمالي نشاط الإحالة وإحصائيات العمولة',
    'Search by one selected identifier. First choose the type, then enter its value in the separate search row.':'ابحث باستخدام معرّف واحد محدد. اختر النوع أولاً ثم أدخل قيمته في صف البحث المنفصل.',
    'Registration Date':'تاريخ التسجيل','USD Wallet Balance':'رصيد محفظة USD','AFN Wallet Balance':'رصيد محفظة AFN',
    'Block Leader':'حظر القائد','Global controls for the referral program. Existing records and history are preserved.':'عناصر التحكم العامة لبرنامج الإحالة. يتم الاحتفاظ بالسجلات والسجل الحاليين.',
    'Referral link copied.':'تم نسخ رابط الإحالة.','Leader referral earnings updated.':'تم تحديث أرباح إحالة القائد.',
    'Enter a commission percentage from 0 to 100.':'أدخل نسبة عمولة من ٠ إلى ١٠٠.',
    'Enter a whole number from 1 to 360 days.':'أدخل عدداً صحيحاً من ١ إلى ٣٦٠ يوماً.',
    'United Arab Emirates':'الإمارات العربية المتحدة','Saudi Arabia':'المملكة العربية السعودية','Turkey':'تركيا','United States':'الولايات المتحدة',
    'United Kingdom':'المملكة المتحدة','Canada':'كندا','Australia':'أستراليا','Germany':'ألمانيا','France':'فرنسا','China':'الصين',
    'Russia':'روسيا','Qatar':'قطر','Kuwait':'الكويت','Oman':'عُمان','Bahrain':'البحرين','Malaysia':'ماليزيا',
    'Indonesia':'إندونيسيا','Bangladesh':'بنغلاديش','Nepal':'نيبال','Iran':'إيران',
    'Badakhshan':'بدخشان','Badghis':'بادغيس','Baghlan':'بغلان','Balkh':'بلخ','Bamyan':'باميان','Daykundi':'دايكوندي',
    'Farah':'فراه','Faryab':'فارياب','Ghazni':'غزني','Ghor':'غور','Helmand':'هلمند','Herat':'هرات',
    'Jowzjan':'جوزجان','Kabul':'كابول','Kandahar':'قندهار','Kapisa':'كابيسا','Khost':'خوست','Kunar':'كونر',
    'Kunduz':'قندوز','Laghman':'لغمان','Logar':'لوغر','Nangarhar':'ننغرهار','Nimroz':'نيمروز','Nuristan':'نورستان',
    'Paktia':'بكتيا','Paktika':'بكتيكا','Panjshir':'بانشير','Parwan':'بروان','Samangan':'سمنغان',
    'Takhar':'تخار','Uruzgan':'أوروزغان','Wardak':'ورداك','Zabul':'زابول'
  });

  var wordMaps = {
    ps: {
      the:'د',your:'ستاسو',you:'تاسو',yourself:'ځان',my:'زما',our:'زموږ',this:'دا',that:'هغه',all:'ټول',total:'ټول',new:'نوی',old:'زوړ',
      account:'حساب',accounts:'حسابونه',user:'کارن',users:'کاروونکي',member:'غړی',members:'غړي',profile:'پروفایل',dashboard:'ډشبورډ',
      wallet:'والټ',balance:'بیلانس',balances:'بیلانسونه',amount:'اندازه',number:'شمېره',card:'کارت',email:'ایمیل',phone:'ټیلیفون',
      mobile:'موبایل',name:'نوم',first:'لومړی',last:'وروستی',full:'بشپړ',country:'هېواد',province:'ولایت',district:'ولسوالي',
      date:'نېټه',time:'وخت',status:'حالت',type:'ډول',details:'جزئیات',information:'معلومات',history:'تاریخچه',record:'ریکارډ',
      records:'ریکارډونه',transaction:'راکړه ورکړه',transactions:'راکړې ورکړې',deposit:'زېرمه',deposits:'زېرمې',withdrawal:'ایستل',
      withdrawals:'ایستل',withdraw:'ایستل',send:'لېږل',sent:'لېږل شوی',receive:'ترلاسه کول',received:'ترلاسه شوی',
      search:'لټون',filter:'چاڼ',save:'ثبت',saved:'ثبت شوی',cancel:'لغوه',close:'بندول',back:'بېرته',next:'بل',
      previous:'مخکینی',continue:'دوام',confirm:'تایید',submit:'سپارل',loading:'لوډ کېږي',please:'مهرباني وکړئ',
      wait:'انتظار',success:'بریا',successful:'بریالی',failed:'ناکام',error:'تېروتنه',available:'شته',unavailable:'نشته',
      active:'فعال',inactive:'غیرفعال',pending:'تر کار لاندې',approved:'تایید شوی',rejected:'رد شوی',completed:'بشپړ شوی',
      blocked:'بند شوی',unblocked:'خلاص شوی',enabled:'فعال',disabled:'غیرفعال',on:'چالان',off:'بند',
      referral:'ریفرل',referrals:'ریفرلونه',invited:'بلل شوی',invite:'بلنه',inviter:'بلونکی',leader:'مشر',network:'شبکه',
      commission:'کمېشن',paid:'ورکړل شوی',payment:'تادیه',payments:'تادیات',profit:'ګټه',loss:'تاوان',net:'خالص',
      position:'موقعیت',positions:'موقعیتونه',staking:'سټېکینګ',stake:'سټېک',staked:'سټېک شوی',unlock:'خلاصول',
      locked:'قلف شوی',remaining:'پاتې',days:'ورځې',day:'ورځ',level:'کچه',levels:'کچې',rate:'نرخ',percent:'سلنه',
      searchtype:'د لټون ډول',results:'پایلې',result:'پایله',message:'پیغام',subject:'موضوع',support:'ملاتړ',
      request:'غوښتنه',requests:'غوښتنې',delete:'ړنګول',deletion:'ړنګول',permanent:'تلپاتې',scheduled:'مهالویش شوی',
      today:'نن',week:'اوونۍ',month:'میاشت',year:'کال',alltime:'ټول وخت',refresh:'تازه کول',copy:'کاپي',link:'لینک',
      code:'کوډ',password:'پاسورډ',verification:'تایید',identity:'هویت',document:'سند',documents:'اسناد',
      system:'سیستم',settings:'تنظیمات',theme:'بڼه',dark:'تیاره',light:'روښانه',home:'کور',control:'کنټرول',
      admin:'اډمین',administrator:'مدیر',management:'مدیریت',manage:'اداره کول',view:'لیدل',open:'پرانیستل',
      details:'جزئیات',data:'ډاټا',total:'ټول',minimum:'لږ تر لږه',maximum:'تر ټولو ډېر',original:'اصلي',
      principal:'پانګه',returned:'بېرته ورکړل شوی',return:'بېرته ورکول',maturity:'پخېدو',expiry:'پای',
      search:'لټون',field:'برخه',value:'ارزښت',global:'عمومي',individual:'انفرادي',financial:'مالي',
      administrative:'اداري',action:'کړنه',actions:'کړنې',workflow:'کاري بهیر',summary:'لنډیز',member:'غړی',
      information:'معلومات',invitation:'بلنه',friends:'ملګري',friend:'ملګری',grow:'پراخول',track:'څارل',
      rewards:'انعامونه',reward:'انعام',paid:'ورکړل شوی',pending:'په تمه',direct:'مستقیم',inactive:'غیرفعال',
      active:'فعال',network:'شبکه',asset:'شتمني',distribution:'وېش',daily:'ورځنی',existing:'موجود',newly:'نوی',
      created:'جوړ شوی',configuration:'تنظیم',configured:'تنظیم شوی',highest:'لوړ',number:'شمېره',percent:'سلنه',
      status:'حالت',action:'کړنه',edit:'سمول',change:'بدلول',save:'ثبت',program:'پروګرام',commission:'کمېشن',
      administrator:'مدیر',note:'یادښت',required:'اړین',final:'وروستی',review:'بیاکتنه',verify:'تاییدول',
      before:'مخکې',after:'وروسته',approving:'تاییدول',unlock:'خلاصول',request:'غوښتنه',search:'لټون',
      type:'ډول',selected:'ټاکل شوی',another:'بل',different:'توپیر لرونکی',choose:'ټاکل',try:'هڅه',again:'بیا',
      no:'نه',found:'وموندل شو',yet:'تر اوسه',unable:'ناتوانه',load:'لوډ کول',loading:'لوډ کېږي'
    },
    fa: {
      the:'',your:'شما',you:'شما',my:'من',our:'ما',this:'این',that:'آن',all:'همه',total:'مجموع',new:'جدید',old:'قدیمی',
      account:'حساب',accounts:'حساب‌ها',user:'کاربر',users:'کاربران',member:'عضو',members:'اعضا',profile:'پروفایل',dashboard:'داشبورد',
      wallet:'کیف پول',balance:'موجودی',balances:'موجودی‌ها',amount:'مقدار',number:'شماره',card:'کارت',email:'ایمیل',phone:'تلفن',
      mobile:'موبایل',name:'نام',first:'اول',last:'آخر',full:'کامل',country:'کشور',province:'ولایت',district:'ولسوالی',
      date:'تاریخ',time:'زمان',status:'وضعیت',type:'نوع',details:'جزئیات',information:'اطلاعات',history:'تاریخچه',record:'سابقه',
      records:'سوابق',transaction:'تراکنش',transactions:'تراکنش‌ها',deposit:'واریز',deposits:'واریزها',withdrawal:'برداشت',
      withdrawals:'برداشت‌ها',withdraw:'برداشت',send:'ارسال',sent:'ارسال‌شده',receive:'دریافت',received:'دریافت‌شده',
      search:'جستجو',filter:'فیلتر',save:'ذخیره',saved:'ذخیره‌شده',cancel:'لغو',close:'بستن',back:'بازگشت',next:'بعدی',
      previous:'قبلی',continue:'ادامه',confirm:'تأیید',submit:'ارسال',loading:'در حال بارگذاری',please:'لطفاً',
      wait:'انتظار',success:'موفقیت',successful:'موفق',failed:'ناموفق',error:'خطا',available:'در دسترس',unavailable:'غیرقابل دسترس',
      active:'فعال',inactive:'غیرفعال',pending:'در انتظار',approved:'تأییدشده',rejected:'ردشده',completed:'تکمیل‌شده',
      blocked:'مسدود',unblocked:'رفع مسدودی',enabled:'فعال',disabled:'غیرفعال',on:'روشن',off:'خاموش',
      referral:'معرفی',referrals:'معرفی‌ها',invited:'دعوت‌شده',invite:'دعوت',inviter:'دعوت‌کننده',leader:'سرگروه',network:'شبکه',
      commission:'کمیسیون',paid:'پرداخت‌شده',payment:'پرداخت',payments:'پرداخت‌ها',profit:'سود',loss:'زیان',net:'خالص',
      position:'موقعیت',positions:'موقعیت‌ها',staking:'استیکینگ',stake:'استیک',staked:'استیک‌شده',unlock:'آزادسازی',
      locked:'قفل‌شده',remaining:'باقی‌مانده',days:'روزها',day:'روز',level:'سطح',levels:'سطوح',rate:'نرخ',percent:'درصد',
      results:'نتایج',result:'نتیجه',message:'پیام',subject:'موضوع',support:'پشتیبانی',
      request:'درخواست',requests:'درخواست‌ها',delete:'حذف',deletion:'حذف',permanent:'دائمی',scheduled:'زمان‌بندی‌شده',
      today:'امروز',week:'هفته',month:'ماه',year:'سال',refresh:'تازه‌سازی',copy:'کپی',link:'پیوند',
      code:'کد',password:'رمز عبور',verification:'تأیید',identity:'هویت',document:'سند',documents:'اسناد',
      system:'سیستم',settings:'تنظیمات',theme:'پوسته',dark:'تاریک',light:'روشن',home:'خانه',control:'مدیریت',
      admin:'مدیر',administrator:'مدیر',management:'مدیریت',manage:'مدیریت کردن',view:'مشاهده',open:'باز کردن',
      data:'داده',minimum:'حداقل',maximum:'حداکثر',original:'اصلی',principal:'سرمایه',returned:'بازگردانده‌شده',
      return:'بازگشت',maturity:'سررسید',expiry:'انقضا',field:'فیلد',value:'مقدار',global:'سراسری',individual:'فردی',
      financial:'مالی',administrative:'اداری',action:'عملیات',actions:'اقدامات',workflow:'روند',summary:'خلاصه',
      invitation:'دعوت',friends:'دوستان',friend:'دوست',grow:'گسترش',track:'پیگیری',rewards:'پاداش‌ها',reward:'پاداش',
      direct:'مستقیم',asset:'دارایی',distribution:'توزیع',daily:'روزانه',existing:'موجود',newly:'جدید',
      created:'ایجادشده',configuration:'تنظیمات',configured:'تنظیم‌شده',highest:'بالاترین',program:'برنامه',
      note:'یادداشت',required:'الزامی',final:'نهایی',review:'بررسی',verify:'تأیید',before:'قبل',after:'بعد',
      approving:'تأیید',selected:'انتخاب‌شده',another:'دیگر',different:'متفاوت',choose:'انتخاب',try:'تلاش',again:'دوباره',
      no:'هیچ',found:'یافت‌شده',yet:'هنوز',unable:'ناتوان',load:'بارگذاری',loading:'در حال بارگذاری'
    },
    ar: {
      the:'',your:'الخاص بك',you:'أنت',my:'لي',our:'لنا',this:'هذا',that:'ذلك',all:'جميع',total:'إجمالي',new:'جديد',old:'قديم',
      account:'الحساب',accounts:'الحسابات',user:'المستخدم',users:'المستخدمون',member:'عضو',members:'الأعضاء',profile:'الملف الشخصي',dashboard:'لوحة التحكم',
      wallet:'المحفظة',balance:'الرصيد',balances:'الأرصدة',amount:'المبلغ',number:'الرقم',card:'البطاقة',email:'البريد الإلكتروني',phone:'الهاتف',
      mobile:'الهاتف المحمول',name:'الاسم',first:'الأول',last:'الأخير',full:'الكامل',country:'البلد',province:'المقاطعة',district:'المنطقة',
      date:'التاريخ',time:'الوقت',status:'الحالة',type:'النوع',details:'التفاصيل',information:'المعلومات',history:'السجل',record:'السجل',
      records:'السجلات',transaction:'المعاملة',transactions:'المعاملات',deposit:'إيداع',deposits:'الإيداعات',withdrawal:'السحب',
      withdrawals:'السحوبات',withdraw:'سحب',send:'إرسال',sent:'مرسل',receive:'استلام',received:'مستلم',
      search:'بحث',filter:'تصفية',save:'حفظ',saved:'محفوظ',cancel:'إلغاء',close:'إغلاق',back:'رجوع',next:'التالي',
      previous:'السابق',continue:'متابعة',confirm:'تأكيد',submit:'إرسال',loading:'جارٍ التحميل',please:'يرجى',
      wait:'انتظار',success:'نجاح',successful:'ناجح',failed:'فشل',error:'خطأ',available:'متاح',unavailable:'غير متاح',
      active:'نشط',inactive:'غير نشط',pending:'قيد الانتظار',approved:'تمت الموافقة',rejected:'مرفوض',completed:'مكتمل',
      blocked:'محظور',unblocked:'تم إلغاء الحظر',enabled:'مفعّل',disabled:'معطّل',on:'تشغيل',off:'إيقاف',
      referral:'الإحالة',referrals:'الإحالات',invited:'مدعو',invite:'دعوة',inviter:'الداعي',leader:'القائد',network:'الشبكة',
      commission:'العمولة',paid:'مدفوع',payment:'الدفع',payments:'المدفوعات',profit:'الربح',loss:'الخسارة',net:'الصافي',
      position:'المركز',positions:'المراكز',staking:'التخزين',stake:'تخزين',staked:'مخزن',unlock:'فك القفل',
      locked:'مقفل',remaining:'متبقي',days:'أيام',day:'يوم',level:'المستوى',levels:'المستويات',rate:'السعر',percent:'النسبة',
      results:'النتائج',result:'النتيجة',message:'الرسالة',subject:'الموضوع',support:'الدعم',
      request:'الطلب',requests:'الطلبات',delete:'حذف',deletion:'الحذف',permanent:'دائم',scheduled:'مجدول',
      today:'اليوم',week:'الأسبوع',month:'الشهر',year:'السنة',refresh:'تحديث',copy:'نسخ',link:'الرابط',
      code:'الرمز',password:'كلمة المرور',verification:'التحقق',identity:'الهوية',document:'المستند',documents:'المستندات',
      system:'النظام',settings:'الإعدادات',theme:'المظهر',dark:'داكن',light:'فاتح',home:'الرئيسية',control:'الإدارة',
      admin:'المسؤول',administrator:'المسؤول',management:'الإدارة',manage:'إدارة',view:'عرض',open:'فتح',
      data:'البيانات',minimum:'الحد الأدنى',maximum:'الحد الأقصى',original:'الأصلي',principal:'رأس المال',returned:'معاد',
      return:'إعادة',maturity:'الاستحقاق',expiry:'الانتهاء',field:'الحقل',value:'القيمة',global:'عام',individual:'فردي',
      financial:'مالي',administrative:'إداري',action:'إجراء',actions:'إجراءات',workflow:'سير العمل',summary:'ملخص',
      invitation:'الدعوة',friends:'الأصدقاء',friend:'صديق',grow:'توسيع',track:'متابعة',rewards:'المكافآت',reward:'مكافأة',
      direct:'مباشر',asset:'الأصل',distribution:'التوزيع',daily:'يومي',existing:'الحالي',newly:'جديد',
      created:'تم إنشاؤه',configuration:'الإعداد',configured:'مُعد',highest:'الأعلى',program:'البرنامج',
      note:'ملاحظة',required:'مطلوب',final:'نهائي',review:'مراجعة',verify:'تحقق',before:'قبل',after:'بعد',
      approving:'الموافقة',selected:'المحدد',another:'آخر',different:'مختلف',choose:'اختر',try:'حاول',again:'مرة أخرى',
      no:'لا',found:'تم العثور',yet:'بعد',unable:'تعذر',load:'تحميل',loading:'جارٍ التحميل'
    }
  };

  /* Extend common UI words so short dynamic labels and validation messages are translated too. */
  Object.assign(wordMaps.ps, {
    and:'او',or:'یا',to:'ته',for:'لپاره',with:'سره',from:'څخه',in:'کې',on:'پر',by:'له خوا',at:'په',is:'دی',are:'دي',
    was:'و',were:'وو',be:'وي',has:'لري',have:'لري',will:'به',we:'موږ',it:'دا',can:'کولای شي',must:'باید',not:'نه',
    a:'یو',an:'یو',of:'د',as:'په توګه',if:'که',when:'کله',after:'وروسته',before:'مخکې',more:'نور',each:'هر',
    per:'په هر',other:'بل',only:'یوازې',enter:'ولیکئ',choose:'وټاکئ',select:'وټاکئ',write:'ولیکئ',start:'پیل',
    conversation:'خبرې اترې',conversations:'خبرې اترې',chat:'چټ',inbox:'صندوق',history:'تاریخچه',replied:'ځواب ورکړل شوی',
    username:'کارن نوم',attachment:'ضمیمه',attachments:'ضمیمې',image:'انځور',photo:'انځور',audio:'غږ',voice:'غږ',
    microphone:'مایکروفون',access:'لاسرسی',temporarily:'لنډمهاله',later:'وروسته',valid:'سم',configured:'تنظیم شوی',
    settings:'تنظیمات',fee:'فیس',exchange:'تبادله',rate:'نرخ',zero:'صفر',greater:'زیات',than:'څخه',insufficient:'ناکافي',
    changed:'بدل شوی',permanently:'د تل لپاره',closed:'تړل شوی',reopen:'بیا پرانیستل',stop:'درول',remove:'لرې کول',
    attach:'نښلول',delete:'ړنګول',saved:'ثبت شوی',sent:'لېږل شوی',recording:'ثبتول',browser:'براوزر',secure:'خوندي'
  });
  Object.assign(wordMaps.fa, {
    and:'و',or:'یا',to:'به',for:'برای',with:'با',from:'از',in:'در',on:'روی',by:'توسط',at:'در',is:'است',are:'هستند',
    was:'بود',were:'بودند',be:'باشد',has:'دارد',have:'دارند',will:'خواهد',we:'ما',it:'آن',can:'می‌تواند',must:'باید',not:'نیست',
    a:'یک',an:'یک',of:'از',as:'به عنوان',if:'اگر',when:'هنگامی که',after:'پس از',before:'قبل از',more:'بیشتر',each:'هر',
    per:'برای هر',other:'دیگر',only:'فقط',enter:'وارد کنید',choose:'انتخاب کنید',select:'انتخاب کنید',write:'بنویسید',start:'شروع',
    conversation:'گفتگو',conversations:'گفتگوها',chat:'گفتگو',inbox:'صندوق',replied:'پاسخ داده شد',
    username:'نام کاربری',attachment:'پیوست',attachments:'پیوست‌ها',image:'تصویر',photo:'عکس',audio:'صدا',voice:'صدا',
    microphone:'میکروفون',access:'دسترسی',temporarily:'موقتاً',later:'بعداً',valid:'معتبر',configured:'تنظیم‌شده',
    settings:'تنظیمات',fee:'کارمزد',exchange:'تبدیل',rate:'نرخ',zero:'صفر',greater:'بیشتر',than:'از',insufficient:'ناکافی',
    changed:'تغییرکرده',permanently:'برای همیشه',closed:'بسته',reopen:'بازگشایی',stop:'توقف',remove:'حذف',
    attach:'پیوست',delete:'حذف',saved:'ذخیره‌شده',sent:'ارسال‌شده',recording:'ضبط',browser:'مرورگر',secure:'امن'
  });
  Object.assign(wordMaps.ar, {
    and:'و',or:'أو',to:'إلى',for:'لـ',with:'مع',from:'من',in:'في',on:'على',by:'بواسطة',at:'في',is:'هو',are:'هم',
    was:'كان',were:'كانوا',be:'يكون',has:'لديه',have:'لديهم',will:'سوف',we:'نحن',it:'هو',can:'يمكن',must:'يجب',not:'ليس',
    a:'',an:'',of:'من',as:'بصفة',if:'إذا',when:'عندما',after:'بعد',before:'قبل',more:'المزيد',each:'كل',
    per:'لكل',other:'آخر',only:'فقط',enter:'أدخل',choose:'اختر',select:'حدد',write:'اكتب',start:'ابدأ',
    conversation:'محادثة',conversations:'محادثات',chat:'دردشة',inbox:'صندوق',replied:'تم الرد',
    username:'اسم المستخدم',attachment:'مرفق',attachments:'مرفقات',image:'صورة',photo:'صورة',audio:'صوت',voice:'صوت',
    microphone:'ميكروفون',access:'وصول',temporarily:'مؤقتاً',later:'لاحقاً',valid:'صالح',configured:'مُعد',
    settings:'إعدادات',fee:'رسوم',exchange:'تحويل',rate:'سعر',zero:'صفر',greater:'أكبر',than:'من',insufficient:'غير كافٍ',
    changed:'متغير',permanently:'نهائياً',closed:'مغلق',reopen:'إعادة فتح',stop:'إيقاف',remove:'إزالة',
    attach:'إرفاق',delete:'حذف',saved:'محفوظ',sent:'مرسل',recording:'تسجيل',browser:'متصفح',secure:'آمن'
  });


  Object.assign(ps, {
  "Please sign in to your account first.": "لومړی خپل حساب ته ننوځئ.",
  "Please sign in to your HEWAD COIN account.": "خپل HEWAD COIN حساب ته ننوځئ.",
  "Please sign in to your HEWAD COIN account first.": "لومړی خپل HEWAD COIN حساب ته ننوځئ.",
  "Please sign in first.": "لومړی خپل حساب ته ننوځئ.",
  "Unable to load AFN Wallet information.": "د AFN والټ معلومات نه لوډېږي.",
  "Unable to load withdrawal information.": "د ایستلو معلومات نه لوډېږي.",
  "Submitting request…": "غوښتنه لېږل کېږي…",
  "Confirm and Submit Request": "غوښتنه تایید او وسپارئ",
  "Unable to submit withdrawal request.": "د ایستلو غوښتنه ونه لېږل شوه.",
  "Deposit History": "د ډیپازېټ تاریخچه",
  "Withdrawal History": "د ایستلو تاریخچه",
  "All Transactions": "ټولې معاملې",
  "Deposit request": "د ډیپازېټ غوښتنه",
  "Withdraw request": "د ایستلو غوښتنه",
  "Unable to load transaction history.": "د معاملاتو تاریخچه نه لوډېږي.",
  "Deposit module could not load.": "د ډیپازېټ برخه نه لوډېږي.",
  "Deposit module failed to load.": "د ډیپازېټ برخه په لوډ کېدو کې ناکامه شوه.",
  "← WALLET": "← والټ",
  "← Dashboard": "← ډشبورډ",
  "Secure account connection is not ready. Please refresh and try again.": "د حساب خوندي اتصال چمتو نه دی. پاڼه تازه او بیا هڅه وکړئ.",
  "Dashboard container is not ready. Please refresh.": "د ډشبورډ برخه چمتو نه ده. پاڼه تازه کړئ.",
  "A deposit address could not be generated.": "د ډیپازېټ پته جوړه نه شوه.",
  "Deposit address copied.": "د ډیپازېټ پته کاپي شوه.",
  "Copy was blocked by this browser. Press and hold the address to copy it.": "دې براوزر د کاپي کولو مخه ونیوله. د پتې د کاپي کولو لپاره پرې ګوته کېږدئ.",
  "Could not refresh deposit history.": "د ډیپازېټ تاریخچه تازه نه شوه.",
  "Deposit page could not load.": "د ډیپازېټ پاڼه نه لوډېږي.",
  "Digital Staking": "ډیجیټل سټېکینګ",
  "Matured · unlock available": "موده پوره شوې · خلاصول ممکن دي",
  "Pending admin approval": "د اډمین تایید ته په تمه",
  "Blocked by admin": "د اډمین له خوا بند شوی",
  "Unlock Pending": "د خلاصولو غوښتنه په تمه ده",
  "HEWAD DIGITAL STAKING": "HEWAD ډیجیټل سټېکینګ",
  "STAKE YOUR HDC": "خپل HDC سټېک کړئ",
  "PROJECT STAKING OVERVIEW": "د پروژې د سټېکینګ لنډیز",
  "Please enter a valid amount within the available balance and plan limits.": "د شته بیلانس او پلان د محدودیتونو دننه سمه اندازه ولیکئ.",
  "🎉 Congratulations!": "🎉 مبارک مو شه!",
  "HDC has been successfully staked for 360 days.": "HDC په بریالیتوب د ۳۶۰ ورځو لپاره سټېک شول.",
  "Could not start staking.": "سټېکینګ پیل نه شو.",
  "VIEW POSITION DETAILS": "د پوزیشن جزئیات وګورئ",
  "HIDE POSITION DETAILS": "د پوزیشن جزئیات پټ کړئ",
  "Could not open the staking page. Please refresh and try again.": "د سټېکینګ پاڼه نه پرانیستل کېږي. پاڼه تازه او بیا هڅه وکړئ.",
  "Submit an unlock request? Your HDC will return only after administrator approval.": "د خلاصولو غوښتنه وسپارئ؟ ستاسو HDC به یوازې د اډمین له تایید وروسته بېرته درکړل شي.",
  "Unlock request sent to the administrator.": "د خلاصولو غوښتنه اډمین ته ولېږل شوه.",
  "Unlock request failed.": "د خلاصولو غوښتنه ناکامه شوه.",
  "No active 360-day HDC plan.": "د HDC فعاله ۳۶۰ ورځنۍ طرحه نشته.",
  "Minimum stake updated.": "د سټېکینګ لږترلږه اندازه تازه شوه.",
  "Pending Position": "په تمه پوزیشن",
  "Blocked Position": "بند شوی پوزیشن",
  "Unlocked Position": "خلاص شوی پوزیشن",
  "Reset Position": "پوزیشن بیا تنظیم کړئ",
  "Full Name": "بشپړ نوم",
  "KYC Status": "د KYC حالت",
  "Email Address": "ایمیل ادرس",
  "Mobile Number": "د موبایل شمېره",
  "Referral Code": "د ریفرل کوډ",
  "Card Number": "د کارت شمېره",
  "Available HDC Balance": "د HDC شته بیلانس",
  "Staked HDC Balance": "سټېک شوی HDC بیلانس",
  "Position ID": "د پوزیشن پېژندشمېره",
  "Stake Date": "د سټېک نېټه",
  "Stake Amount": "د سټېک اندازه",
  "USD Rate at Stake": "د سټېک پر مهال د USD نرخ",
  "USD Value at Stake": "د سټېک پر مهال د USD ارزښت",
  "Lock Duration": "د قلف موده",
  "360 Days": "۳۶۰ ورځې",
  "Maturity Date": "د پای نېټه",
  "Unlock Request Date": "د خلاصولو د غوښتنې نېټه",
  "Total Profit": "ټوله ګټه",
  "Total Loss": "ټول زیان",
  "Net Result": "خالصه پایله",
  "Block Date": "د بندېدو نېټه",
  "Reset Date": "د بیا تنظیم نېټه",
  "Admin Action": "د اډمین کړنه",
  "Admin Action Date": "د اډمین د کړنې نېټه",
  "Admin Note": "د اډمین یادښت",
  "Principal Return Date": "د اصلي پانګې د بېرته ورکړې نېټه",
  "No distributions yet.": "تر اوسه وېش نه دی شوی.",
  "PROFIT DISTRIBUTION": "د ګټې وېش",
  "LOSS DISTRIBUTION": "د زیان وېش",
  "TOTAL PROFIT": "ټوله ګټه",
  "TOTAL LOSS": "ټول زیان",
  "Distribution failed.": "د ګټې/زیان وېش ناکام شو.",
  "Reset this position? No HDC will be returned.": "دا پوزیشن بیا تنظیم کړئ؟ هېڅ HDC به بېرته نه ورکول کېږي.",
  "Block this position? The HDC will remain locked.": "دا پوزیشن بند کړئ؟ HDC به قلف پاتې شي.",
  "Unblock and return the original HDC to the member balance?": "بندیز لرې او اصلي HDC د غړي بیلانس ته بېرته ورکړئ؟",
  "Approve unlock and return the original HDC to the member balance?": "خلاصول تایید او اصلي HDC د غړي بیلانس ته بېرته ورکړئ؟",
  "Position action completed:": "د پوزیشن کړنه بشپړه شوه:",
  "Position action failed.": "د پوزیشن کړنه ناکامه شوه.",
  "Please enter a valid Gift Code.": "سم د ډالۍ کوډ ولیکئ.",
  "Could not redeem this Gift Code.": "دا د ډالۍ کوډ فعال نه شو.",
  "✓ Your Telegram account is connected.": "✓ ستاسو ټیلیګرام حساب وصل شو.",
  "GENERATE NEW CODE": "نوی کوډ جوړ کړئ",
  "Could not generate code.": "کوډ جوړ نه شو.",
  "TRY AGAIN": "بیا هڅه وکړئ",
  "COPIED ✓": "کاپي شو ✓",
  "Copy unavailable — select the code above": "کاپي ممکن نه دی — پورته کوډ وټاکئ",
  "Reset Password": "پاسورډ بیا تنظیم کړئ",
  "Enter the email address linked to your HEWAD COIN account. We will send a 6-digit verification code.": "د خپل HEWAD COIN حساب تړلی ایمیل ادرس ولیکئ. موږ به شپږ عددي تایید کوډ درولېږو.",
  "SEND VERIFICATION CODE": "د تایید کوډ ولېږئ",
  "Verify Your Email": "خپل ایمیل تایید کړئ",
  "Enter the 6-digit code sent to your email address.": "خپل ایمیل ته لېږل شوی شپږ عددي کوډ ولیکئ.",
  "VERIFY CODE": "کوډ تایید کړئ",
  "Create New Password": "نوی پاسورډ جوړ کړئ",
  "Choose a new password for your existing HEWAD COIN account.": "د خپل موجود HEWAD COIN حساب لپاره نوی پاسورډ وټاکئ.",
  "UPDATE PASSWORD": "پاسورډ تازه کړئ",
  "Please enter a valid email address.": "سم ایمیل ادرس ولیکئ.",
  "Enter the complete 6-digit code.": "بشپړ شپږ عددي کوډ ولیکئ.",
  "Email verified. You can now set your new password.": "ایمیل تایید شو. اوس نوی پاسورډ ټاکلای شئ.",
  "Password must be at least 8 characters.": "پاسورډ باید لږ تر لږه ۸ توري ولري.",
  "The passwords do not match.": "پاسورډونه سره برابر نه دي.",
  "Your password has been updated successfully. You can now sign in.": "ستاسو پاسورډ په بریالیتوب تازه شو. اوس ننوتلای شئ.",
  "Password updated. Please sign in with your new password.": "پاسورډ تازه شو. د نوي پاسورډ په وسیله ننوځئ.",
  "Forgot Password?": "پاسورډ مو هېر شوی؟",
  "Loading members…": "غړي لوډ کېږي…",
  "Loading profile and activity…": "پروفایل او فعالیت لوډ کېږي…",
  "No username": "کارن نوم نشته",
  "No phone": "د ټیلیفون شمېره نشته",
  "Please enter a valid amount and reason.": "سمه اندازه او دلیل ولیکئ.",
  "Balance changed successfully. The member has been notified.": "بیلانس په بریالیتوب بدل شو. غړی خبر کړل شو.",
  "Account status updated.": "د حساب حالت تازه شو.",
  "Balance added": "بیلانس زیات شو",
  "Cut Back": "کمښت",
  "Enter a valid amount and a reason / audit note.": "سمه اندازه او دلیل/د پلټنې یادښت ولیکئ.",
  "Balance adjustment completed and recorded. New balance:": "د بیلانس سمون بشپړ او ثبت شو. نوی بیلانس:",
  "Balance adjustment failed. No balance change was confirmed.": "د بیلانس سمون ناکام شو. د بیلانس بدلون نه دی تایید شوی.",
  "Review & confirm adjustment": "سمون بیا وګورئ او تایید یې کړئ",
  "US Dollar (USD)": "امریکایي ډالر (USD)",
  "Afghan Afghani (AFN)": "افغانۍ (AFN)",
  "Not active": "غیر فعال",
  "No rate saved": "نرخ نه دی ثبت شوی",
  "Enter a valid rate greater than zero.": "له صفر څخه لوړ سم نرخ ولیکئ.",
  "Admin note must be 1000 characters or fewer.": "د اډمین یادښت باید تر ۱۰۰۰ تورو زیات نه وي.",
  "Please type APPROVE or REJECT.": "مهرباني وکړئ APPROVE یا REJECT ولیکئ.",
  "Support reply saved.": "د ملاتړ ځواب ثبت شو.",
  "All Users": "ټول کاروونکي",
  "User Management": "د کاروونکو مدیریت",
  "Balance Management": "د بیلانس مدیریت",
  "Withdraw Management": "د ایستلو مدیریت",
  "Send HDC": "HDC ولېږئ",
  "Staking Management": "د سټېکینګ مدیریت",
  "Position Management": "د پوزیشنونو مدیریت",
  "Mining Management": "د ماینینګ مدیریت",
  "Gift Management": "د ډالیو مدیریت",
  "Referral Management": "د ریفرل مدیریت",
  "KYC Management": "د KYC مدیریت",
  "Transaction History": "د معاملاتو تاریخچه",
  "Admin List": "د اډمینانو لېست",
  "First Name": "لومړی نوم",
  "Last Name": "تخلص",
  "Identity Verification": "د هویت تایید",
  "Account Verification": "د حساب تایید",
  "Not verified": "تایید شوی نه دی",
  "Active Positions": "فعال پوزیشنونه",
  "Total Staked HDC": "ټول سټېک شوي HDC",
  "Referral Earnings": "د ریفرل عاید",
  "Account Status": "د حساب حالت",
  "ADMIN MANAGEMENT": "د اډمین مدیریت",
  "Only the verified Super Admin can create, delete or control staff administrators.": "یوازې تایید شوی سوپر اډمین د کارکوونکو اډمینان جوړول، ړنګول یا کنټرولولای شي.",
  "Active Admin": "فعال اډمین",
  "Find a registered user using one of four search methods.": "ثبت شوی کاروونکی د څلورو لټون لارو څخه په یوې ومومئ.",
  "Searching securely…": "په خوندي ډول لټون کېږي…",
  "Assign Permissions": "اجازې وټاکئ",
  "Select only the permissions this administrator needs. Owner-only powers are never assignable.": "یوازې هغه اجازې وټاکئ چې دا اډمین ورته اړتیا لري. د مالک ځانګړې واکونه نه شي سپارل کېدای.",
  "Administrator added and permissions saved.": "اډمین اضافه او اجازې یې ثبت شوې.",
  "Could not add administrator.": "اډمین اضافه نه شو.",
  "Delete Admin": "اډمین ړنګ کړئ",
  "Admin Control": "د اډمین کنټرول",
  "Manage permissions, account status and administrator access.": "اجازې، د حساب حالت او د اډمین لاسرسی اداره کړئ.",
  "Activate Admin": "اډمین فعال کړئ",
  "Suspend Admin": "اډمین وځنډوئ",
  "Permissions updated and audited.": "اجازې تازه او ثبت شوې.",
  "Administrator status updated.": "د اډمین حالت تازه شو.",
  "Administrator deleted.": "اډمین ړنګ شو.",
  "Admin Audit Log": "د اډمین د پلټنې ثبت",
  "COMING SOON": "ژر راځي",
  "COMING SOON —": "ژر راځي —",
  "This feature is coming soon.": "دا ځانګړنه به ډېر ژر فعاله شي.",
  "DASHBOARD CONTROL": "د ډشبورډ کنټرول",
  "SITE CONTROL": "د وېبپاڼې کنټرول",
  "FUTURE OPEN OPTIONS": "راتلونکي فعال انتخابونه",
  "FUTURE CLOSED OPTIONS": "راتلونکي بند انتخابونه",
  "Could not load history.": "تاریخچه لوډ نه شوه.",
  "Saved successfully.": "په بریالیتوب ثبت شو.",
  "Save Changes": "بدلونونه ثبت کړئ",
  "Previous settings restored.": "مخکیني تنظیمات بېرته راوګرځېدل.",
  "Control Panel": "د کنټرول پینل",
  "Administrator access required.": "د اډمین لاسرسی اړین دی.",
  "Loading saved amount…": "ثبت شوې اندازه لوډ کېږي…",
  "No gift codes found.": "د ډالۍ کوډونه ونه موندل شول.",
  "Gift Code copied:": "د ډالۍ کوډ کاپي شو:",
  "Copy failed. Select and copy the code manually.": "کاپي ناکام شو. کوډ په لاس وټاکئ او کاپي یې کړئ.",
  "CREATE GIFT CODE": "د ډالۍ کوډ جوړ کړئ",
  "Enter a valid HDC amount greater than zero.": "له صفر څخه زیاته سمه HDC اندازه ولیکئ.",
  "Daily Gift amount updated and saved.": "د ورځنۍ ډالۍ اندازه تازه او ثبت شوه.",
  "SAVE DAILY AMOUNT": "د ورځنۍ اندازې ثبتول",
  "Please try again.": "مهرباني وکړئ بیا هڅه وکړئ.",
  "Available balance is below the minimum withdrawal of": "شته بیلانس د ایستلو له لږترلږه اندازې څخه کم دی:",
  "Enter a valid BEP20 wallet address": "سم BEP20 والټ ادرس ولیکئ",
  "Minimum withdrawal is": "د ایستلو لږترلږه اندازه ده:",
  "BEP20 wallet address is required.": "د BEP20 والټ ادرس اړین دی.",
  "Insufficient available USDT balance.": "شته USDT بیلانس کافي نه دی.",
  "Final Confirmation": "وروستی تایید",
  "Review Withdrawal": "د ایستلو غوښتنه بیا وګورئ",
  "SECOND CONFIRMATION": "دویم تایید",
  "FINAL REVIEW": "وروستۍ کتنه",
  "Confirm your withdrawal": "خپل ایستل تایید کړئ",
  "Please confirm all withdrawal details once more before submitting.": "له سپارلو مخکې د ایستلو ټول جزئیات یو ځل بیا تایید کړئ.",
  "Review every detail before sending your request.": "د غوښتنې له لېږلو مخکې هر جزئیات وګورئ.",
  "Withdrawal Successful": "ایستل په بریالیتوب بشپړ شول",
  "Fee Status": "د فیس حالت",
  "Minimum Limit": "لږترلږه حد",
  "Maximum Limit": "اعظمي حد",
  "Withdraw Request": "د ایستلو غوښتنه",
  "Withdraw Approve": "د ایستلو تایید",
  "Withdraw Reject": "د ایستلو رد",
  "All Withdrawals": "ټول ایستل",
  "Withdrawn Dollars": "ایستل شوي ډالر",
  "Withdraw History": "د ایستلو تاریخچه",
  "Binance UID": "د بایننس UID",
  "AFN Balance": "د AFN بیلانس",
  "USD Balance": "د USD بیلانس",
  "HEWAD COIN Balance": "د HEWAD COIN بیلانس",
  "Staked HDC": "سټېک شوي HDC",
  "Total Positions": "ټول پوزیشنونه",
  "Withdraw Network": "د ایستلو شبکه",
  "Binance Account Name": "د بایننس حساب نوم",
  "Net Transfer": "خالص لېږد",
  "Wallet Address": "د والټ ادرس",
  "Request Date": "د غوښتنې نېټه",
  "Approval Date": "د تایید نېټه",
  "Rejection Date": "د رد نېټه",
  "Payment Date": "د تادیې نېټه",
  "Rejection Reason": "د رد دلیل",
  "Not provided": "نه دی ورکړل شوی",
  "A rejection reason is required.": "د رد دلیل اړین دی.",
  "Request rejected. Reserved funds were released.": "غوښتنه رد شوه. ساتل شوې پیسې بېرته ازادې شوې.",
  "USDT BEP20": "USDT BEP20",
  "Binance Payment Reference": "د بایننس د تادیې حواله",
  "TX Hash / Payment Reference": "د TX Hash / تادیې حواله",
  "Approved KYC and an active account are required.": "تایید شوی KYC او فعال حساب اړین دي.",
  "No separate minimum": "جلا لږترلږه حد نشته",
  "No separate maximum": "جلا اعظمي حد نشته",
  "Check your Binance account details and withdrawal amount.": "د خپل بایننس حساب جزئیات او د ایستلو اندازه وګورئ.",
  "Binance UID withdrawal request submitted successfully.": "د بایننس UID د ایستلو غوښتنه په بریالیتوب وسپارل شوه.",
  "Mining page mount point is unavailable.": "د ماینینګ پاڼې ځای شتون نه لري.",
  "HDC added to your Wallet.": "HDC ستاسو والټ ته اضافه شول.",
  "Mining tap failed. Please try again.": "د ماینینګ ټک ناکام شو. بیا هڅه وکړئ.",
  "Please sign in and complete account verification.": "خپل حساب ته ننوځئ او د حساب تایید بشپړ کړئ.",
  "Profile photo updated.": "د پروفایل انځور تازه شو.",
  "Profile photo removed.": "د پروفایل انځور لرې شو.",
  "This account has been suspended. Contact support.": "دا حساب ځنډول شوی دی. له ملاتړ سره اړیکه ونیسئ."
});
  Object.assign(fa, {
  "Please sign in to your account first.": "ابتدا وارد حساب خود شوید.",
  "Please sign in to your HEWAD COIN account.": "وارد حساب HEWAD COIN خود شوید.",
  "Please sign in to your HEWAD COIN account first.": "ابتدا وارد حساب HEWAD COIN خود شوید.",
  "Please sign in first.": "ابتدا وارد حساب شوید.",
  "Unable to load AFN Wallet information.": "بارگذاری اطلاعات کیف پول AFN ممکن نیست.",
  "Unable to load withdrawal information.": "بارگذاری اطلاعات برداشت ممکن نیست.",
  "Submitting request…": "درخواست در حال ارسال است…",
  "Confirm and Submit Request": "تأیید و ارسال درخواست",
  "Unable to submit withdrawal request.": "ارسال درخواست برداشت ممکن نشد.",
  "Deposit History": "تاریخچه واریز",
  "Withdrawal History": "تاریخچه برداشت",
  "All Transactions": "تمام تراکنش‌ها",
  "Deposit request": "درخواست واریز",
  "Withdraw request": "درخواست برداشت",
  "Unable to load transaction history.": "بارگذاری تاریخچه تراکنش‌ها ممکن نیست.",
  "Deposit module could not load.": "بخش واریز بارگذاری نشد.",
  "← WALLET": "← کیف پول",
  "← Dashboard": "← داشبورد",
  "Secure account connection is not ready. Please refresh and try again.": "اتصال امن حساب آماده نیست. صفحه را تازه‌سازی کرده و دوباره تلاش کنید.",
  "Dashboard container is not ready. Please refresh.": "بخش داشبورد آماده نیست. صفحه را تازه‌سازی کنید.",
  "A deposit address could not be generated.": "ایجاد آدرس واریز ممکن نشد.",
  "Deposit address copied.": "آدرس واریز کپی شد.",
  "Could not refresh deposit history.": "تازه‌سازی تاریخچه واریز ممکن نشد.",
  "Deposit page could not load.": "صفحه واریز بارگذاری نشد.",
  "Digital Staking": "استیکینگ دیجیتال",
  "Matured · unlock available": "مدت تکمیل شد · آزادسازی ممکن است",
  "Pending admin approval": "در انتظار تأیید مدیر",
  "Blocked by admin": "مسدودشده توسط مدیر",
  "Unlock Pending": "در انتظار آزادسازی",
  "HEWAD DIGITAL STAKING": "استیکینگ دیجیتال HEWAD",
  "STAKE YOUR HDC": "HDC خود را استیک کنید",
  "PROJECT STAKING OVERVIEW": "نمای کلی استیکینگ پروژه",
  "Please enter a valid amount within the available balance and plan limits.": "مقدار معتبری در محدوده موجودی و محدودیت‌های طرح وارد کنید.",
  "🎉 Congratulations!": "🎉 تبریک!",
  "HDC has been successfully staked for 360 days.": "HDC با موفقیت برای ۳۶۰ روز استیک شد.",
  "Could not start staking.": "شروع استیکینگ ممکن نشد.",
  "VIEW POSITION DETAILS": "مشاهده جزئیات موقعیت",
  "HIDE POSITION DETAILS": "پنهان کردن جزئیات موقعیت",
  "Could not open the staking page. Please refresh and try again.": "صفحه استیکینگ باز نشد. صفحه را تازه‌سازی و دوباره تلاش کنید.",
  "Submit an unlock request? Your HDC will return only after administrator approval.": "درخواست آزادسازی ارسال شود؟ HDC شما فقط پس از تأیید مدیر بازگردانده می‌شود.",
  "Unlock request sent to the administrator.": "درخواست آزادسازی برای مدیر ارسال شد.",
  "Unlock request failed.": "درخواست آزادسازی ناموفق بود.",
  "No active 360-day HDC plan.": "هیچ طرح فعال ۳۶۰ روزه HDC وجود ندارد.",
  "Minimum stake updated.": "حداقل مقدار استیکینگ به‌روزرسانی شد.",
  "Pending Position": "موقعیت در انتظار",
  "Blocked Position": "موقعیت مسدود",
  "Unlocked Position": "موقعیت آزادشده",
  "Reset Position": "بازنشانی موقعیت",
  "Full Name": "نام کامل",
  "KYC Status": "وضعیت KYC",
  "Email Address": "نشانی ایمیل",
  "Mobile Number": "شماره موبایل",
  "Referral Code": "کد معرفی",
  "Card Number": "شماره کارت",
  "Available HDC Balance": "موجودی قابل استفاده HDC",
  "Staked HDC Balance": "موجودی استیک‌شده HDC",
  "Position ID": "شناسه موقعیت",
  "Stake Date": "تاریخ استیک",
  "Stake Amount": "مقدار استیک",
  "USD Rate at Stake": "نرخ USD هنگام استیک",
  "USD Value at Stake": "ارزش USD هنگام استیک",
  "Lock Duration": "مدت قفل",
  "360 Days": "۳۶۰ روز",
  "Maturity Date": "تاریخ سررسید",
  "Unlock Request Date": "تاریخ درخواست آزادسازی",
  "Total Profit": "مجموع سود",
  "Total Loss": "مجموع زیان",
  "Net Result": "نتیجه خالص",
  "Block Date": "تاریخ مسدودسازی",
  "Reset Date": "تاریخ بازنشانی",
  "Admin Action": "اقدام مدیر",
  "Admin Action Date": "تاریخ اقدام مدیر",
  "Admin Note": "یادداشت مدیر",
  "Principal Return Date": "تاریخ بازگشت اصل سرمایه",
  "No distributions yet.": "هنوز توزیعی انجام نشده است.",
  "PROFIT DISTRIBUTION": "توزیع سود",
  "LOSS DISTRIBUTION": "توزیع زیان",
  "TOTAL PROFIT": "مجموع سود",
  "TOTAL LOSS": "مجموع زیان",
  "Distribution failed.": "توزیع ناموفق بود.",
  "Reset this position? No HDC will be returned.": "این موقعیت بازنشانی شود؟ هیچ HDC بازگردانده نمی‌شود.",
  "Block this position? The HDC will remain locked.": "این موقعیت مسدود شود؟ HDC قفل باقی می‌ماند.",
  "Unblock and return the original HDC to the member balance?": "مسدودی برداشته و HDC اصلی به موجودی عضو بازگردانده شود؟",
  "Approve unlock and return the original HDC to the member balance?": "آزادسازی تأیید و HDC اصلی به موجودی عضو بازگردانده شود؟",
  "Position action completed:": "اقدام موقعیت تکمیل شد:",
  "Position action failed.": "اقدام موقعیت ناموفق بود.",
  "Please enter a valid Gift Code.": "کد هدیه معتبر وارد کنید.",
  "Could not redeem this Gift Code.": "استفاده از این کد هدیه ممکن نشد.",
  "✓ Your Telegram account is connected.": "✓ حساب تلگرام شما متصل شد.",
  "GENERATE NEW CODE": "ایجاد کد جدید",
  "Could not generate code.": "ایجاد کد ممکن نشد.",
  "TRY AGAIN": "تلاش دوباره",
  "COPIED ✓": "کپی شد ✓",
  "Reset Password": "بازنشانی رمز عبور",
  "Enter the email address linked to your HEWAD COIN account. We will send a 6-digit verification code.": "نشانی ایمیل متصل به حساب HEWAD COIN خود را وارد کنید. یک کد تأیید شش‌رقمی ارسال می‌کنیم.",
  "SEND VERIFICATION CODE": "ارسال کد تأیید",
  "Verify Your Email": "تأیید ایمیل شما",
  "Enter the 6-digit code sent to your email address.": "کد شش‌رقمی ارسال‌شده به ایمیل خود را وارد کنید.",
  "VERIFY CODE": "تأیید کد",
  "Create New Password": "ایجاد رمز عبور جدید",
  "Choose a new password for your existing HEWAD COIN account.": "برای حساب فعلی HEWAD COIN خود رمز جدید انتخاب کنید.",
  "UPDATE PASSWORD": "به‌روزرسانی رمز عبور",
  "Please enter a valid email address.": "نشانی ایمیل معتبر وارد کنید.",
  "Enter the complete 6-digit code.": "کد کامل شش‌رقمی را وارد کنید.",
  "Email verified. You can now set your new password.": "ایمیل تأیید شد. اکنون می‌توانید رمز جدید تعیین کنید.",
  "Password must be at least 8 characters.": "رمز عبور باید حداقل ۸ نویسه داشته باشد.",
  "The passwords do not match.": "رمزهای عبور مطابقت ندارند.",
  "Your password has been updated successfully. You can now sign in.": "رمز عبور شما با موفقیت به‌روزرسانی شد. اکنون می‌توانید وارد شوید.",
  "Password updated. Please sign in with your new password.": "رمز عبور به‌روزرسانی شد. با رمز جدید وارد شوید.",
  "Forgot Password?": "رمز عبور را فراموش کرده‌اید؟",
  "Loading members…": "اعضا در حال بارگذاری…",
  "Loading profile and activity…": "پروفایل و فعالیت در حال بارگذاری…",
  "No username": "نام کاربری موجود نیست",
  "No phone": "شماره تلفن موجود نیست",
  "Please enter a valid amount and reason.": "مقدار و دلیل معتبر وارد کنید.",
  "Balance changed successfully. The member has been notified.": "موجودی با موفقیت تغییر کرد. به عضو اطلاع داده شد.",
  "Account status updated.": "وضعیت حساب به‌روزرسانی شد.",
  "Balance added": "موجودی افزوده شد",
  "Cut Back": "کاهش",
  "Enter a valid amount and a reason / audit note.": "مقدار معتبر و دلیل/یادداشت بررسی وارد کنید.",
  "Balance adjustment completed and recorded. New balance:": "تعدیل موجودی تکمیل و ثبت شد. موجودی جدید:",
  "Balance adjustment failed. No balance change was confirmed.": "تعدیل موجودی ناموفق بود. هیچ تغییری در موجودی تأیید نشد.",
  "Review & confirm adjustment": "تعدیل را بررسی و تأیید کنید",
  "US Dollar (USD)": "دالر آمریکایی (USD)",
  "Afghan Afghani (AFN)": "افغانی افغانستان (AFN)",
  "Not active": "غیرفعال",
  "No rate saved": "نرخی ذخیره نشده است",
  "Enter a valid rate greater than zero.": "نرخ معتبر بزرگ‌تر از صفر وارد کنید.",
  "Admin note must be 1000 characters or fewer.": "یادداشت مدیر نباید بیش از ۱۰۰۰ نویسه باشد.",
  "Please type APPROVE or REJECT.": "لطفاً APPROVE یا REJECT را تایپ کنید.",
  "Support reply saved.": "پاسخ پشتیبانی ذخیره شد.",
  "All Users": "همه کاربران",
  "User Management": "مدیریت کاربران",
  "Balance Management": "مدیریت موجودی",
  "Withdraw Management": "مدیریت برداشت",
  "Send HDC": "ارسال HDC",
  "Staking Management": "مدیریت استیکینگ",
  "Position Management": "مدیریت موقعیت‌ها",
  "Mining Management": "مدیریت استخراج",
  "Gift Management": "مدیریت هدایا",
  "Referral Management": "مدیریت معرفی",
  "KYC Management": "مدیریت KYC",
  "Transaction History": "تاریخچه تراکنش‌ها",
  "Admin List": "فهرست مدیران",
  "First Name": "نام",
  "Last Name": "نام خانوادگی",
  "Identity Verification": "تأیید هویت",
  "Account Verification": "تأیید حساب",
  "Not verified": "تأیید نشده",
  "Active Positions": "موقعیت‌های فعال",
  "Total Staked HDC": "مجموع HDC استیک‌شده",
  "Referral Earnings": "درآمد معرفی",
  "Account Status": "وضعیت حساب",
  "ADMIN MANAGEMENT": "مدیریت مدیران",
  "Only the verified Super Admin can create, delete or control staff administrators.": "فقط سوپر ادمین تأییدشده می‌تواند مدیران کارمند را ایجاد، حذف یا کنترل کند.",
  "Active Admin": "مدیر فعال",
  "Find a registered user using one of four search methods.": "کاربر ثبت‌شده را با یکی از چهار روش جستجو پیدا کنید.",
  "Searching securely…": "جستجوی امن در حال انجام…",
  "Assign Permissions": "تعیین دسترسی‌ها",
  "Select only the permissions this administrator needs. Owner-only powers are never assignable.": "فقط دسترسی‌های مورد نیاز این مدیر را انتخاب کنید. اختیارات ویژه مالک قابل واگذاری نیستند.",
  "Administrator added and permissions saved.": "مدیر اضافه و دسترسی‌ها ذخیره شد.",
  "Could not add administrator.": "افزودن مدیر ممکن نشد.",
  "Delete Admin": "حذف مدیر",
  "Admin Control": "کنترل مدیر",
  "Manage permissions, account status and administrator access.": "دسترسی‌ها، وضعیت حساب و دسترسی مدیر را مدیریت کنید.",
  "Activate Admin": "فعال‌سازی مدیر",
  "Suspend Admin": "تعلیق مدیر",
  "Permissions updated and audited.": "دسترسی‌ها به‌روزرسانی و ثبت شد.",
  "Administrator status updated.": "وضعیت مدیر به‌روزرسانی شد.",
  "Administrator deleted.": "مدیر حذف شد.",
  "Admin Audit Log": "گزارش رویدادهای مدیر",
  "COMING SOON": "به‌زودی",
  "COMING SOON —": "به‌زودی —",
  "This feature is coming soon.": "این قابلیت به‌زودی ارائه می‌شود.",
  "DASHBOARD CONTROL": "کنترل داشبورد",
  "SITE CONTROL": "کنترل وب‌سایت",
  "FUTURE OPEN OPTIONS": "گزینه‌های فعال آینده",
  "FUTURE CLOSED OPTIONS": "گزینه‌های غیرفعال آینده",
  "Could not load history.": "بارگذاری تاریخچه ممکن نشد.",
  "Saved successfully.": "با موفقیت ذخیره شد.",
  "Save Changes": "ذخیره تغییرات",
  "Previous settings restored.": "تنظیمات قبلی بازگردانده شد.",
  "Control Panel": "پنل کنترل",
  "Administrator access required.": "دسترسی مدیر الزامی است.",
  "Loading saved amount…": "مقدار ذخیره‌شده در حال بارگذاری…",
  "No gift codes found.": "کد هدیه‌ای یافت نشد.",
  "Gift Code copied:": "کد هدیه کپی شد:",
  "Copy failed. Select and copy the code manually.": "کپی ناموفق بود. کد را دستی انتخاب و کپی کنید.",
  "CREATE GIFT CODE": "ایجاد کد هدیه",
  "Enter a valid HDC amount greater than zero.": "مقدار معتبر HDC بیشتر از صفر وارد کنید.",
  "Daily Gift amount updated and saved.": "مقدار هدیه روزانه به‌روزرسانی و ذخیره شد.",
  "SAVE DAILY AMOUNT": "ذخیره مقدار روزانه",
  "Please try again.": "لطفاً دوباره تلاش کنید.",
  "Available balance is below the minimum withdrawal of": "موجودی قابل استفاده کمتر از حداقل برداشت است:",
  "Enter a valid BEP20 wallet address": "آدرس معتبر کیف پول BEP20 را وارد کنید",
  "Minimum withdrawal is": "حداقل برداشت برابر است با:",
  "BEP20 wallet address is required.": "آدرس کیف پول BEP20 الزامی است.",
  "Insufficient available USDT balance.": "موجودی قابل استفاده USDT کافی نیست.",
  "Final Confirmation": "تأیید نهایی",
  "Review Withdrawal": "بررسی برداشت",
  "SECOND CONFIRMATION": "تأیید دوم",
  "FINAL REVIEW": "بررسی نهایی",
  "Confirm your withdrawal": "برداشت خود را تأیید کنید",
  "Please confirm all withdrawal details once more before submitting.": "پیش از ارسال، تمام جزئیات برداشت را دوباره تأیید کنید.",
  "Review every detail before sending your request.": "پیش از ارسال درخواست، تمام جزئیات را بررسی کنید.",
  "Withdrawal Successful": "برداشت با موفقیت انجام شد",
  "Fee Status": "وضعیت کارمزد",
  "Minimum Limit": "حداقل محدودیت",
  "Maximum Limit": "حداکثر محدودیت",
  "Withdraw Request": "درخواست برداشت",
  "Withdraw Approve": "تأیید برداشت",
  "Withdraw Reject": "رد برداشت",
  "All Withdrawals": "تمام برداشت‌ها",
  "Withdrawn Dollars": "دالرهای برداشت‌شده",
  "Withdraw History": "تاریخچه برداشت",
  "Binance UID": "شناسه بایننس",
  "AFN Balance": "موجودی AFN",
  "USD Balance": "موجودی USD",
  "HEWAD COIN Balance": "موجودی HEWAD COIN",
  "Staked HDC": "HDC استیک‌شده",
  "Total Positions": "مجموع موقعیت‌ها",
  "Withdraw Network": "شبکه برداشت",
  "Binance Account Name": "نام حساب بایننس",
  "Net Transfer": "انتقال خالص",
  "Wallet Address": "آدرس کیف پول",
  "Request Date": "تاریخ درخواست",
  "Approval Date": "تاریخ تأیید",
  "Rejection Date": "تاریخ رد",
  "Payment Date": "تاریخ پرداخت",
  "Rejection Reason": "دلیل رد",
  "Not provided": "ارائه نشده",
  "A rejection reason is required.": "ذکر دلیل رد الزامی است.",
  "Request rejected. Reserved funds were released.": "درخواست رد شد. وجوه رزروشده آزاد گردید.",
  "USDT BEP20": "USDT BEP20",
  "Binance Payment Reference": "مرجع پرداخت بایننس",
  "TX Hash / Payment Reference": "هش تراکنش / مرجع پرداخت",
  "Approved KYC and an active account are required.": "KYC تأییدشده و حساب فعال الزامی است.",
  "No separate minimum": "حداقل جداگانه ندارد",
  "No separate maximum": "حداکثر جداگانه ندارد",
  "Check your Binance account details and withdrawal amount.": "جزئیات حساب بایننس و مقدار برداشت خود را بررسی کنید.",
  "Binance UID withdrawal request submitted successfully.": "درخواست برداشت با شناسه بایننس با موفقیت ارسال شد.",
  "Mining page mount point is unavailable.": "محل نمایش صفحه استخراج در دسترس نیست.",
  "HDC added to your Wallet.": "HDC به کیف پول شما افزوده شد.",
  "Mining tap failed. Please try again.": "عملیات استخراج ناموفق بود. دوباره تلاش کنید.",
  "Please sign in and complete account verification.": "وارد حساب شوید و تأیید حساب را تکمیل کنید.",
  "Profile photo updated.": "عکس پروفایل به‌روزرسانی شد.",
  "Profile photo removed.": "عکس پروفایل حذف شد.",
  "This account has been suspended. Contact support.": "این حساب تعلیق شده است. با پشتیبانی تماس بگیرید."
});
  Object.assign(ar, {
  "Please sign in to your account first.": "يرجى تسجيل الدخول إلى حسابك أولاً.",
  "Please sign in to your HEWAD COIN account.": "يرجى تسجيل الدخول إلى حساب HEWAD COIN الخاص بك.",
  "Please sign in to your HEWAD COIN account first.": "يرجى أولاً تسجيل الدخول إلى حساب HEWAD COIN.",
  "Please sign in first.": "يرجى تسجيل الدخول أولاً.",
  "Unable to load AFN Wallet information.": "تعذر تحميل معلومات محفظة AFN.",
  "Unable to load withdrawal information.": "تعذر تحميل معلومات السحب.",
  "Submitting request…": "جارٍ إرسال الطلب…",
  "Confirm and Submit Request": "تأكيد الطلب وإرساله",
  "Unable to submit withdrawal request.": "تعذر إرسال طلب السحب.",
  "Deposit History": "سجل الإيداعات",
  "Withdrawal History": "سجل السحب",
  "All Transactions": "جميع المعاملات",
  "Deposit request": "طلب إيداع",
  "Withdraw request": "طلب سحب",
  "Unable to load transaction history.": "تعذر تحميل سجل المعاملات.",
  "Deposit module could not load.": "تعذر تحميل قسم الإيداع.",
  "← WALLET": "← المحفظة",
  "← Dashboard": "← لوحة التحكم",
  "Secure account connection is not ready. Please refresh and try again.": "الاتصال الآمن بالحساب غير جاهز. يرجى تحديث الصفحة والمحاولة مجدداً.",
  "Dashboard container is not ready. Please refresh.": "قسم لوحة التحكم غير جاهز. يرجى تحديث الصفحة.",
  "A deposit address could not be generated.": "تعذر إنشاء عنوان الإيداع.",
  "Deposit address copied.": "تم نسخ عنوان الإيداع.",
  "Could not refresh deposit history.": "تعذر تحديث سجل الإيداعات.",
  "Deposit page could not load.": "تعذر تحميل صفحة الإيداع.",
  "Digital Staking": "التخزين الرقمي",
  "Matured · unlock available": "اكتملت المدة · الإلغاء متاح",
  "Pending admin approval": "بانتظار موافقة المسؤول",
  "Blocked by admin": "محظور من المسؤول",
  "Unlock Pending": "الإلغاء قيد الانتظار",
  "HEWAD DIGITAL STAKING": "التخزين الرقمي HEWAD",
  "STAKE YOUR HDC": "قم بتخزين HDC الخاص بك",
  "PROJECT STAKING OVERVIEW": "نظرة عامة على تخزين المشروع",
  "Please enter a valid amount within the available balance and plan limits.": "أدخل مبلغاً صالحاً ضمن الرصيد المتاح وحدود الخطة.",
  "🎉 Congratulations!": "🎉 تهانينا!",
  "HDC has been successfully staked for 360 days.": "تم تخزين HDC بنجاح لمدة ٣٦٠ يوماً.",
  "Could not start staking.": "تعذر بدء التخزين.",
  "VIEW POSITION DETAILS": "عرض تفاصيل المركز",
  "HIDE POSITION DETAILS": "إخفاء تفاصيل المركز",
  "Could not open the staking page. Please refresh and try again.": "تعذر فتح صفحة التخزين. يرجى تحديث الصفحة والمحاولة مجدداً.",
  "Submit an unlock request? Your HDC will return only after administrator approval.": "هل تريد إرسال طلب إلغاء القفل؟ لن يعود HDC إلا بعد موافقة المسؤول.",
  "Unlock request sent to the administrator.": "تم إرسال طلب إلغاء القفل إلى المسؤول.",
  "Unlock request failed.": "فشل طلب إلغاء القفل.",
  "No active 360-day HDC plan.": "لا توجد خطة HDC نشطة لمدة ٣٦٠ يوماً.",
  "Minimum stake updated.": "تم تحديث الحد الأدنى للتخزين.",
  "Pending Position": "مركز قيد الانتظار",
  "Blocked Position": "مركز محظور",
  "Unlocked Position": "مركز تم إلغاء قفله",
  "Reset Position": "إعادة تعيين المركز",
  "Full Name": "الاسم الكامل",
  "KYC Status": "حالة KYC",
  "Email Address": "عنوان البريد الإلكتروني",
  "Mobile Number": "رقم الهاتف المحمول",
  "Referral Code": "رمز الإحالة",
  "Card Number": "رقم البطاقة",
  "Available HDC Balance": "رصيد HDC المتاح",
  "Staked HDC Balance": "رصيد HDC المخزن",
  "Position ID": "معرّف المركز",
  "Stake Date": "تاريخ التخزين",
  "Stake Amount": "مبلغ التخزين",
  "USD Rate at Stake": "سعر USD عند التخزين",
  "USD Value at Stake": "قيمة USD عند التخزين",
  "Lock Duration": "مدة القفل",
  "360 Days": "٣٦٠ يوماً",
  "Maturity Date": "تاريخ الاستحقاق",
  "Unlock Request Date": "تاريخ طلب إلغاء القفل",
  "Total Profit": "إجمالي الربح",
  "Total Loss": "إجمالي الخسارة",
  "Net Result": "النتيجة الصافية",
  "Block Date": "تاريخ الحظر",
  "Reset Date": "تاريخ إعادة التعيين",
  "Admin Action": "إجراء المسؤول",
  "Admin Action Date": "تاريخ إجراء المسؤول",
  "Admin Note": "ملاحظة المسؤول",
  "Principal Return Date": "تاريخ إعادة رأس المال",
  "No distributions yet.": "لا توجد توزيعات حتى الآن.",
  "PROFIT DISTRIBUTION": "توزيع الأرباح",
  "LOSS DISTRIBUTION": "توزيع الخسائر",
  "TOTAL PROFIT": "إجمالي الأرباح",
  "TOTAL LOSS": "إجمالي الخسائر",
  "Distribution failed.": "فشل التوزيع.",
  "Reset this position? No HDC will be returned.": "هل تريد إعادة تعيين هذا المركز؟ لن تتم إعادة أي HDC.",
  "Block this position? The HDC will remain locked.": "هل تريد حظر هذا المركز؟ سيظل HDC مقفلاً.",
  "Unblock and return the original HDC to the member balance?": "هل تريد إلغاء الحظر وإعادة HDC الأصلي إلى رصيد العضو؟",
  "Approve unlock and return the original HDC to the member balance?": "هل توافق على إلغاء القفل وإعادة HDC الأصلي إلى رصيد العضو؟",
  "Position action completed:": "اكتمل إجراء المركز:",
  "Position action failed.": "فشل إجراء المركز.",
  "Please enter a valid Gift Code.": "يرجى إدخال رمز هدية صالح.",
  "Could not redeem this Gift Code.": "تعذر استرداد رمز الهدية هذا.",
  "✓ Your Telegram account is connected.": "✓ تم ربط حساب تيليجرام الخاص بك.",
  "GENERATE NEW CODE": "إنشاء رمز جديد",
  "Could not generate code.": "تعذر إنشاء الرمز.",
  "TRY AGAIN": "حاول مرة أخرى",
  "COPIED ✓": "تم النسخ ✓",
  "Reset Password": "إعادة تعيين كلمة المرور",
  "Enter the email address linked to your HEWAD COIN account. We will send a 6-digit verification code.": "أدخل عنوان البريد الإلكتروني المرتبط بحساب HEWAD COIN. سنرسل رمز تحقق من ٦ أرقام.",
  "SEND VERIFICATION CODE": "إرسال رمز التحقق",
  "Verify Your Email": "تحقق من بريدك الإلكتروني",
  "Enter the 6-digit code sent to your email address.": "أدخل رمز التحقق المكون من ٦ أرقام المرسل إلى بريدك الإلكتروني.",
  "VERIFY CODE": "تحقق من الرمز",
  "Create New Password": "إنشاء كلمة مرور جديدة",
  "Choose a new password for your existing HEWAD COIN account.": "اختر كلمة مرور جديدة لحساب HEWAD COIN الحالي.",
  "UPDATE PASSWORD": "تحديث كلمة المرور",
  "Please enter a valid email address.": "يرجى إدخال عنوان بريد إلكتروني صالح.",
  "Enter the complete 6-digit code.": "أدخل رمز التحقق الكامل المكون من ٦ أرقام.",
  "Email verified. You can now set your new password.": "تم التحقق من البريد الإلكتروني. يمكنك الآن تعيين كلمة مرور جديدة.",
  "Password must be at least 8 characters.": "يجب ألا تقل كلمة المرور عن ٨ أحرف.",
  "The passwords do not match.": "كلمتا المرور غير متطابقتين.",
  "Your password has been updated successfully. You can now sign in.": "تم تحديث كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول.",
  "Password updated. Please sign in with your new password.": "تم تحديث كلمة المرور. يرجى تسجيل الدخول باستخدام كلمة المرور الجديدة.",
  "Forgot Password?": "هل نسيت كلمة المرور؟",
  "Loading members…": "جارٍ تحميل الأعضاء…",
  "Loading profile and activity…": "جارٍ تحميل الملف الشخصي والنشاط…",
  "No username": "لا يوجد اسم مستخدم",
  "No phone": "لا يوجد رقم هاتف",
  "Please enter a valid amount and reason.": "يرجى إدخال مبلغ وسبب صالحين.",
  "Balance changed successfully. The member has been notified.": "تم تغيير الرصيد بنجاح وإخطار العضو.",
  "Account status updated.": "تم تحديث حالة الحساب.",
  "Balance added": "تمت إضافة الرصيد",
  "Cut Back": "خصم",
  "Enter a valid amount and a reason / audit note.": "أدخل مبلغاً صالحاً وسبباً أو ملاحظة تدقيق.",
  "Balance adjustment completed and recorded. New balance:": "اكتمل تعديل الرصيد وتسجيله. الرصيد الجديد:",
  "Balance adjustment failed. No balance change was confirmed.": "فشل تعديل الرصيد. لم يتم تأكيد أي تغيير في الرصيد.",
  "Review & confirm adjustment": "راجع التعديل وأكّده",
  "US Dollar (USD)": "الدولار الأمريكي (USD)",
  "Afghan Afghani (AFN)": "الأفغاني الأفغاني (AFN)",
  "Not active": "غير نشط",
  "No rate saved": "لم يتم حفظ أي سعر",
  "Enter a valid rate greater than zero.": "أدخل سعراً صالحاً أكبر من الصفر.",
  "Admin note must be 1000 characters or fewer.": "يجب ألا تتجاوز ملاحظة المسؤول ١٠٠٠ حرف.",
  "Please type APPROVE or REJECT.": "يرجى كتابة APPROVE أو REJECT.",
  "Support reply saved.": "تم حفظ رد الدعم.",
  "All Users": "جميع المستخدمين",
  "User Management": "إدارة المستخدمين",
  "Balance Management": "إدارة الرصيد",
  "Withdraw Management": "إدارة السحب",
  "Send HDC": "إرسال HDC",
  "Staking Management": "إدارة التخزين",
  "Position Management": "إدارة المراكز",
  "Mining Management": "إدارة التعدين",
  "Gift Management": "إدارة الهدايا",
  "Referral Management": "إدارة الإحالات",
  "KYC Management": "إدارة KYC",
  "Transaction History": "سجل المعاملات",
  "Admin List": "قائمة المسؤولين",
  "First Name": "الاسم الأول",
  "Last Name": "اسم العائلة",
  "Identity Verification": "التحقق من الهوية",
  "Account Verification": "التحقق من الحساب",
  "Not verified": "غير موثق",
  "Active Positions": "المراكز النشطة",
  "Total Staked HDC": "إجمالي HDC المخزن",
  "Referral Earnings": "أرباح الإحالة",
  "Account Status": "حالة الحساب",
  "ADMIN MANAGEMENT": "إدارة المسؤولين",
  "Only the verified Super Admin can create, delete or control staff administrators.": "يمكن للمسؤول الأعلى المعتمد فقط إنشاء مسؤولي الموظفين أو حذفهم أو التحكم بهم.",
  "Active Admin": "مسؤول نشط",
  "Find a registered user using one of four search methods.": "ابحث عن مستخدم مسجل باستخدام إحدى طرق البحث الأربع.",
  "Searching securely…": "جارٍ البحث بأمان…",
  "Assign Permissions": "تعيين الصلاحيات",
  "Select only the permissions this administrator needs. Owner-only powers are never assignable.": "حدد الصلاحيات التي يحتاجها هذا المسؤول فقط. لا يمكن منح صلاحيات المالك الخاصة.",
  "Administrator added and permissions saved.": "تمت إضافة المسؤول وحفظ الصلاحيات.",
  "Could not add administrator.": "تعذرت إضافة المسؤول.",
  "Delete Admin": "حذف المسؤول",
  "Admin Control": "تحكم المسؤول",
  "Manage permissions, account status and administrator access.": "إدارة الصلاحيات وحالة الحساب ووصول المسؤول.",
  "Activate Admin": "تفعيل المسؤول",
  "Suspend Admin": "تعليق المسؤول",
  "Permissions updated and audited.": "تم تحديث الصلاحيات وتدقيقها.",
  "Administrator status updated.": "تم تحديث حالة المسؤول.",
  "Administrator deleted.": "تم حذف المسؤول.",
  "Admin Audit Log": "سجل تدقيق المسؤول",
  "COMING SOON": "قريباً",
  "COMING SOON —": "قريباً —",
  "This feature is coming soon.": "هذه الميزة ستتوفر قريباً.",
  "DASHBOARD CONTROL": "التحكم بلوحة المعلومات",
  "SITE CONTROL": "التحكم بالموقع",
  "FUTURE OPEN OPTIONS": "الخيارات المستقبلية المتاحة",
  "FUTURE CLOSED OPTIONS": "الخيارات المستقبلية المغلقة",
  "Could not load history.": "تعذر تحميل السجل.",
  "Saved successfully.": "تم الحفظ بنجاح.",
  "Save Changes": "حفظ التغييرات",
  "Previous settings restored.": "تمت استعادة الإعدادات السابقة.",
  "Control Panel": "لوحة التحكم",
  "Administrator access required.": "مطلوب وصول المسؤول.",
  "Loading saved amount…": "جارٍ تحميل المبلغ المحفوظ…",
  "No gift codes found.": "لم يتم العثور على رموز هدايا.",
  "Gift Code copied:": "تم نسخ رمز الهدية:",
  "Copy failed. Select and copy the code manually.": "فشل النسخ. حدد الرمز وانسخه يدوياً.",
  "CREATE GIFT CODE": "إنشاء رمز هدية",
  "Enter a valid HDC amount greater than zero.": "أدخل مبلغ HDC صالحاً أكبر من الصفر.",
  "Daily Gift amount updated and saved.": "تم تحديث وحفظ مبلغ الهدية اليومية.",
  "SAVE DAILY AMOUNT": "حفظ المبلغ اليومي",
  "Please try again.": "يرجى المحاولة مرة أخرى.",
  "Available balance is below the minimum withdrawal of": "الرصيد المتاح أقل من الحد الأدنى للسحب وهو:",
  "Enter a valid BEP20 wallet address": "أدخل عنوان محفظة BEP20 صالحاً",
  "Minimum withdrawal is": "الحد الأدنى للسحب هو:",
  "BEP20 wallet address is required.": "عنوان محفظة BEP20 مطلوب.",
  "Insufficient available USDT balance.": "رصيد USDT المتاح غير كافٍ.",
  "Final Confirmation": "التأكيد النهائي",
  "Review Withdrawal": "مراجعة السحب",
  "SECOND CONFIRMATION": "التأكيد الثاني",
  "FINAL REVIEW": "المراجعة النهائية",
  "Confirm your withdrawal": "أكد عملية السحب",
  "Please confirm all withdrawal details once more before submitting.": "يرجى تأكيد جميع تفاصيل السحب مرة أخرى قبل الإرسال.",
  "Review every detail before sending your request.": "راجع كل التفاصيل قبل إرسال طلبك.",
  "Withdrawal Successful": "تم السحب بنجاح",
  "Fee Status": "حالة الرسوم",
  "Minimum Limit": "الحد الأدنى",
  "Maximum Limit": "الحد الأقصى",
  "Withdraw Request": "طلب سحب",
  "Withdraw Approve": "الموافقة على السحب",
  "Withdraw Reject": "رفض السحب",
  "All Withdrawals": "جميع عمليات السحب",
  "Withdrawn Dollars": "الدولارات المسحوبة",
  "Withdraw History": "سجل السحب",
  "Binance UID": "معرّف Binance",
  "AFN Balance": "رصيد AFN",
  "USD Balance": "رصيد USD",
  "HEWAD COIN Balance": "رصيد HEWAD COIN",
  "Staked HDC": "HDC المخزن",
  "Total Positions": "إجمالي المراكز",
  "Withdraw Network": "شبكة السحب",
  "Binance Account Name": "اسم حساب Binance",
  "Net Transfer": "التحويل الصافي",
  "Wallet Address": "عنوان المحفظة",
  "Request Date": "تاريخ الطلب",
  "Approval Date": "تاريخ الموافقة",
  "Rejection Date": "تاريخ الرفض",
  "Payment Date": "تاريخ الدفع",
  "Rejection Reason": "سبب الرفض",
  "Not provided": "غير مقدم",
  "A rejection reason is required.": "سبب الرفض مطلوب.",
  "Request rejected. Reserved funds were released.": "تم رفض الطلب وإطلاق الأموال المحجوزة.",
  "USDT BEP20": "USDT BEP20",
  "Binance Payment Reference": "مرجع دفع Binance",
  "TX Hash / Payment Reference": "هاش المعاملة / مرجع الدفع",
  "Approved KYC and an active account are required.": "يلزم اعتماد KYC وأن يكون الحساب نشطاً.",
  "No separate minimum": "لا يوجد حد أدنى منفصل",
  "No separate maximum": "لا يوجد حد أقصى منفصل",
  "Check your Binance account details and withdrawal amount.": "تحقق من تفاصيل حساب Binance ومبلغ السحب.",
  "Binance UID withdrawal request submitted successfully.": "تم إرسال طلب السحب باستخدام Binance UID بنجاح.",
  "Mining page mount point is unavailable.": "موضع صفحة التعدين غير متاح.",
  "HDC added to your Wallet.": "تمت إضافة HDC إلى محفظتك.",
  "Mining tap failed. Please try again.": "فشلت عملية التعدين. يرجى المحاولة مرة أخرى.",
  "Please sign in and complete account verification.": "يرجى تسجيل الدخول وإكمال التحقق من الحساب.",
  "Profile photo updated.": "تم تحديث صورة الملف الشخصي.",
  "Profile photo removed.": "تمت إزالة صورة الملف الشخصي.",
  "This account has been suspended. Contact support.": "تم تعليق هذا الحساب. اتصل بالدعم."
});

  function translatePhrase(key, language) {
    var dict = dictionaries[language];
    if (!dict) return null;
    if (Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
    var words = wordMaps[language];
    if (!words || !/[A-Za-z]/.test(key)) return null;
    var tokens = key.match(/[A-Za-z]+(?:['’][A-Za-z]+)?|[^A-Za-z]+/g) || [];
    var total = 0, translated = 0;
    var result = tokens.map(function (token) {
      if (!/^[A-Za-z]+(?:['’][A-Za-z]+)?$/.test(token)) return token;
      total++;
      var lower = token.toLowerCase();
      if (!Object.prototype.hasOwnProperty.call(words, lower) || words[lower] === '') return token;
      translated++;
      var value = words[lower];
      if (token === token.toUpperCase()) value = value.toUpperCase();
      else if (token.charAt(0) === token.charAt(0).toUpperCase()) value = value.charAt(0).toUpperCase() + value.slice(1);
      return value;
    }).join('');
    return total && translated / total >= 0.72 && (translated >= 2 || (total === 1 && translated === 1)) ? result : null;
  }

  /* Exact dashboard labels: home menu, membership card and every navigation item. */
  Object.assign(ps, {
    'HOME MENU':'اصلي مېنو','HOME':'کور','ADMIN CONTROL':'د اډمین مدیریت',
    'All administration tools, systems and processes':'د ادارې ټولې وسیلې، سیستمونه او بهیرونه',
    'GOLD MEMBER CARD':'د سرو زرو غړیتوب کارت','ACTIVE':'فعال','IDENTIFICATION':'د پېژندنې معلومات',
    'NAME':'نوم','COUNTRY':'هېواد','CARD NUMBER':'د کارت شمېره','COPY':'کاپي','BALANCE':'بیلانس',
    'USD':'امریکایي ډالر','HDC':'Hewad Coin','AFN':'افغانۍ','CARD CREATED:':'د کارت د جوړېدو نېټه:',
    'DASHBOARD MENU':'د ډشبورډ مېنو','Convert':'تبادله','Send Hewad':'هېواد ولېږئ',
    'Deposit':'زېرمه','Staking':'سټېکینګ','Withdraw':'ایستل','Binance UID':'د بایننس UID',
    'Gift':'ډالۍ','Mining':'استخراج','Ambassador':'استازی','Wallet':'والټ',
    'Withdrawal Stats':'د ایستلو احصائیې','Transactions':'راکړې ورکړې','Referral':'ریفرل',
    'AFN Wallet':'د افغانیو والټ','Home':'کور','Swap':'تبادله','Support':'ملاتړ','Profile':'پروفایل'
  });
  Object.assign(fa, {
    'HOME MENU':'منوی اصلی','HOME':'خانه','ADMIN CONTROL':'مدیریت مدیر',
    'All administration tools, systems and processes':'همه ابزارها، سیستم‌ها و روندهای مدیریتی',
    'GOLD MEMBER CARD':'کارت عضویت طلایی','ACTIVE':'فعال','IDENTIFICATION':'مشخصات هویتی',
    'NAME':'نام','COUNTRY':'کشور','CARD NUMBER':'شماره کارت','COPY':'کاپی','BALANCE':'موجودی',
    'USD':'دالر آمریکایی','HDC':'Hewad Coin','AFN':'افغانی','CARD CREATED:':'تاریخ ایجاد کارت:',
    'DASHBOARD MENU':'منوی داشبورد','Convert':'تبدیل','Send Hewad':'ارسال هیواد',
    'Deposit':'واریز','Staking':'استیکینگ','Withdraw':'برداشت','Binance UID':'شناسه بایننس',
    'Gift':'هدیه','Mining':'استخراج','Ambassador':'سفیر','Wallet':'کیف پول',
    'Withdrawal Stats':'آمار برداشت','Transactions':'تراکنش‌ها','Referral':'معرفی',
    'AFN Wallet':'کیف پول افغانی','Home':'خانه','Swap':'تبدیل','Support':'پشتیبانی','Profile':'پروفایل'
  });
  Object.assign(ar, {
    'HOME MENU':'القائمة الرئيسية','HOME':'الرئيسية','ADMIN CONTROL':'إدارة المدير',
    'All administration tools, systems and processes':'جميع أدوات الإدارة والأنظمة والإجراءات',
    'GOLD MEMBER CARD':'بطاقة العضوية الذهبية','ACTIVE':'نشط','IDENTIFICATION':'بيانات التعريف',
    'NAME':'الاسم','COUNTRY':'الدولة','CARD NUMBER':'رقم البطاقة','COPY':'نسخ','BALANCE':'الرصيد',
    'USD':'الدولار الأمريكي','HDC':'Hewad Coin','AFN':'الأفغاني','CARD CREATED:':'تاريخ إنشاء البطاقة:',
    'DASHBOARD MENU':'قائمة لوحة التحكم','Convert':'تحويل','Send Hewad':'إرسال هيواد',
    'Deposit':'إيداع','Staking':'التخزين','Withdraw':'سحب','Binance UID':'معرّف باينانس',
    'Gift':'هدية','Mining':'التعدين','Ambassador':'السفير','Wallet':'المحفظة',
    'Withdrawal Stats':'إحصائيات السحب','Transactions':'المعاملات','Referral':'الإحالة',
    'AFN Wallet':'محفظة الأفغاني','Home':'الرئيسية','Swap':'تحويل','Support':'الدعم','Profile':'الملف الشخصي'
  });

  /* Exact uppercase labels used by the actual dashboard service tiles.
     These differ from the longer title-case action names above. */
  Object.assign(ps, {
    'HOME MENU':'اصلي مېنو','DASHBOARD MENU':'د ډشبورډ مېنو',
    'CONVERT':'تبادله','SEND':'لېږل','DEPOSIT':'زېرمه','STAKING':'سټېکینګ',
    'WITHDRAW':'ایستل','GIFT':'ډالۍ','MINING':'استخراج','AMBASSADOR':'استازی',
    'WALLET':'والټ','STATS':'احصائیې','TRANSACTIONS':'راکړې ورکړې',
    'SOCIAL':'ټولنیزې رسنۍ','REFERRAL':'ریفرل'
  });
  Object.assign(fa, {
    'HOME MENU':'منوی اصلی','DASHBOARD MENU':'منوی داشبورد',
    'CONVERT':'تبدیل','SEND':'ارسال','DEPOSIT':'واریز','STAKING':'استیکینگ',
    'WITHDRAW':'برداشت','GIFT':'هدیه','MINING':'استخراج','AMBASSADOR':'سفیر',
    'WALLET':'کیف پول','STATS':'آمار','TRANSACTIONS':'تراکنش‌ها',
    'SOCIAL':'شبکه‌های اجتماعی','REFERRAL':'معرفی'
  });
  Object.assign(ar, {
    'HOME MENU':'القائمة الرئيسية','DASHBOARD MENU':'قائمة لوحة التحكم',
    'CONVERT':'تحويل','SEND':'إرسال','DEPOSIT':'إيداع','STAKING':'التخزين',
    'WITHDRAW':'سحب','GIFT':'هدية','MINING':'التعدين','AMBASSADOR':'السفير',
    'WALLET':'المحفظة','STATS':'الإحصائيات','TRANSACTIONS':'المعاملات',
    'SOCIAL':'وسائل التواصل','REFERRAL':'الإحالة'
  });

  Object.assign(ps, {
    'BINANCE UID':'د بایننس UID','AFN WALLET':'د افغانیو والټ'
  });
  Object.assign(fa, {
    'BINANCE UID':'شناسه بایننس','AFN WALLET':'کیف پول افغانی'
  });
  Object.assign(ar, {
    'BINANCE UID':'معرّف باينانس','AFN WALLET':'محفظة الأفغاني'
  });

  var dictionaries = { ps: ps, fa: fa, ar: ar };

  /* Translate dashboard controls by their stable action IDs as well as text.
     The visible tile captions are abbreviated uppercase labels (SEND, STATS,
     SOCIAL, etc.), while their data-action values use longer title-case names. */
  function translateDashboardMenu(language) {
    var tileKeys = {
      'Convert':'CONVERT','Send Hewad':'SEND','Deposit':'DEPOSIT',
      'Staking':'STAKING','Withdraw':'WITHDRAW','Gift':'GIFT',
      'Mining':'MINING','Ambassador':'AMBASSADOR','Withdrawal Stats':'STATS',
      'Transactions':'TRANSACTIONS','Social Media':'SOCIAL','Referral':'REFERRAL',
      'Binance UID':'BINANCE UID','AFN Wallet':'AFN WALLET'
    };
    var labelKeys = {
      'CONVERT':'CONVERT','SEND':'SEND','DEPOSIT':'DEPOSIT','STAKING':'STAKING',
      'WITHDRAW':'WITHDRAW','GIFT':'GIFT','MINING':'MINING','AMBASSADOR':'AMBASSADOR',
      'WALLET':'WALLET','STATS':'STATS','TRANSACTIONS':'TRANSACTIONS',
      'SOCIAL':'SOCIAL','REFERRAL':'REFERRAL','BINANCE UID':'BINANCE UID',
      'AFN WALLET':'AFN WALLET'
    };
    document.querySelectorAll('#dashboard .dash-tile').forEach(function (tile) {
      var label = tile.querySelector('.dash-tile-name');
      if (!label) return;
      if (!label.hasAttribute('data-hwc-original-language-label')) {
        label.setAttribute('data-hwc-original-language-label', label.textContent.trim());
      }
      var action = tile.getAttribute('data-action') || '';
      var original = label.getAttribute('data-hwc-original-language-label') || '';
      var key = tile.getAttribute('data-nav') === 'wallet' ? 'WALLET' : (tileKeys[action] || labelKeys[original.toUpperCase()]);
      var translated = language === 'en' ? original : (key ? translatePhrase(key, language) : null);
      if (translated && label.textContent !== translated) label.textContent = translated;
    });

    var heading = document.querySelector('#dashboardMain .dash-section-title');
    if (heading) {
      if (!heading.hasAttribute('data-hwc-original-language-label')) {
        heading.setAttribute('data-hwc-original-language-label', heading.textContent.trim());
      }
      var headingSource = heading.getAttribute('data-hwc-original-language-label') || '';
      var headingText = language === 'en' ? headingSource : translatePhrase(headingSource, language);
      if (headingText && heading.textContent !== headingText) heading.textContent = headingText;
    }

    var navKeys = {home:'Home',wallet:'Wallet',swap:'Swap',support:'Support',profile:'Profile'};
    document.querySelectorAll('#dashboard .hwc-mobile-nav-btn').forEach(function (button) {
      var label = button.querySelector('.hwc-nav-label');
      var key = navKeys[button.getAttribute('data-hwc-nav-action') || ''];
      if (!label || !key) return;
      if (!label.hasAttribute('data-hwc-original-language-label')) {
        label.setAttribute('data-hwc-original-language-label', label.textContent.trim());
      }
      var source = label.getAttribute('data-hwc-original-language-label') || key;
      var text = language === 'en' ? source : translatePhrase(key, language);
      if (text && label.textContent !== text) label.textContent = text;
    });
  }

  var originalNodes = new WeakMap();
  var originalAttributes = new WeakMap();
  var applying = false;

  function normalize(value) { return String(value || '').replace(/\s+/g, ' ').trim(); }
  function captureOriginalRoot(root) {
    if (!root) return;
    if (root.nodeType === 1 && root.closest && root.closest('.hwc-global-language-picker, .hwc-dashboard-language')) return;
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
    if (parent.closest('.hwc-global-language-picker, .hwc-dashboard-language')) return;
    if (/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|INPUT)$/i.test(parent.tagName)) return;
    if (parent.closest('[contenteditable="true"]')) return;
    if (!originalNodes.has(node)) originalNodes.set(node, node.nodeValue);
    var source = originalNodes.get(node);
    var key = normalize(source);
    if (!key) return;
    if (key !== source.trim()) {
      /* Preserve surrounding whitespace when text nodes contain indentation. */
    }
    var target = language === 'en' ? source : translatePhrase(key, language);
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
      if (el.closest && el.closest('.hwc-global-language-picker, .hwc-dashboard-language')) return;
      attrs.forEach(function (attr) {
        if (!el.hasAttribute(attr)) return;
        var store = originalAttributes.get(el) || {};
        var source = Object.prototype.hasOwnProperty.call(store, attr) ? store[attr] : el.getAttribute(attr);
        var key = normalize(source);
        var target = language === 'en' ? source : translatePhrase(key, language);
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
    if (applying) return;
    current = supported.indexOf(language) >= 0 ? language : 'en';
    if (observer) observer.disconnect();
    applying = true;
    try {
      if (typeof originalApply === 'function') {
        try { originalApply(current); } catch (error) { console.error('Existing language handler:', error); }
      }
      document.documentElement.lang = current;
      document.documentElement.dir = current === 'en' ? 'ltr' : 'rtl';
      if (select && select.value !== current) select.value = current;
      try { localStorage.setItem('hewad-coin-language', current); } catch (_) {}
      translateRoot(document.body, current);
      translateDashboardMenu(current);
      document.dispatchEvent(new CustomEvent('hewad-language-changed', { detail: { language: current } }));
    } finally {
      applying = false;
      if (observer) {
        observer.takeRecords();
        observer.observe(document.body, { childList: true, characterData: true, characterDataOldValue: true, attributes: true, attributeOldValue: true, attributeFilter: ['placeholder', 'title', 'aria-label', 'alt'], subtree: true });
      }
    }
  }

  /* Shared globe picker: remains visible on home, login and signup screens.
     The dashboard has its own matching header control and hides this one. */
  (function mountGlobalLanguagePicker() {
    if (!select || !select.parentElement || select.parentElement.querySelector('.hwc-global-language-picker')) return;
    var style = document.createElement('style');
    style.id = 'hwc-global-language-picker-style';
    style.textContent = [
      '.language-wrap{position:fixed!important;z-index:10030!important;top:12px!important;right:12px!important}',
      '.language-select{display:none!important}',
      '.hwc-global-language-picker{position:relative;display:inline-block}',
      '.hwc-global-language-trigger{width:40px;height:40px;min-width:40px;border:1px solid #d6a93b;border-radius:12px;background:rgba(12,10,7,.94);color:#f5c743;font-size:21px;display:grid;place-items:center;cursor:pointer;box-shadow:0 4px 14px #0008}',
      '.hwc-global-language-menu{position:absolute;top:46px;right:0;z-index:10040;min-width:148px;padding:5px;border:1px solid #80601d;border-radius:12px;background:#17130b;box-shadow:0 12px 30px #0009;display:none}',
      '.hwc-global-language-picker.open .hwc-global-language-menu{display:grid;grid-template-columns:1fr;grid-auto-flow:row;align-items:stretch;gap:4px}',
      '.hwc-global-language-option{display:flex;align-items:center;justify-content:flex-start;box-sizing:border-box;width:100%;min-height:42px;padding:9px 12px;border:0;border-radius:8px;background:transparent;color:#f7e7bd;text-align:start;font-size:13px;line-height:1.35;cursor:pointer}',
      '.hwc-global-language-option:hover,.hwc-global-language-option[aria-selected="true"]{background:#493716;color:#ffe08a}',
      'body.theme-light .hwc-global-language-trigger{background:#fff;color:#8b6819;border-color:#e3d4ac}',
      'body.theme-light .hwc-global-language-menu{background:#fff;border-color:#d8c28b}',
      'body.theme-light .hwc-global-language-option{color:#322817}',
      'body.theme-light .hwc-global-language-option:hover,body.theme-light .hwc-global-language-option[aria-selected="true"]{background:#f5e9c8;color:#76530b}'
    ].join('');
    document.head.appendChild(style);
    var wrap = document.createElement('div');
    wrap.className = 'hwc-global-language-picker';
    wrap.innerHTML = '<button type="button" class="hwc-global-language-trigger" aria-label="Change language" aria-haspopup="true" aria-expanded="false">🌐</button><div class="hwc-global-language-menu" role="menu"></div>';
    select.parentElement.appendChild(wrap);
    var trigger = wrap.querySelector('button');
    var menu = wrap.querySelector('.hwc-global-language-menu');
    var names = [{value:'ps',name:'پښتو'},{value:'fa',name:'دری'},{value:'en',name:'English'},{value:'ar',name:'العربية'}];
    function render() {
      menu.innerHTML = '';
      names.forEach(function (item) {
        var option = document.createElement('button');
        option.type = 'button';
        option.className = 'hwc-global-language-option';
        option.setAttribute('role','menuitemradio');
        option.setAttribute('aria-selected',select.value === item.value ? 'true' : 'false');
        option.textContent = item.name;
        option.addEventListener('click',function(event){
          event.preventDefault(); event.stopPropagation();
          select.value = item.value;
          select.dispatchEvent(new Event('change',{bubbles:true}));
          wrap.classList.remove('open');
          trigger.setAttribute('aria-expanded','false');
        });
        menu.appendChild(option);
      });
    }
    trigger.addEventListener('click',function(event){
      event.stopPropagation();
      var open = !wrap.classList.contains('open');
      wrap.classList.toggle('open',open);
      trigger.setAttribute('aria-expanded',open?'true':'false');
    });
    document.addEventListener('click',function(event){
      if(!wrap.contains(event.target)){wrap.classList.remove('open');trigger.setAttribute('aria-expanded','false');}
    });
    select.addEventListener('change',render);
    document.addEventListener('hewad-language-changed',render);
    render();
  })();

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
    applying = true;
    try {
      textNodes.forEach(function (node) {
        if (node && node.parentElement) translateTextNode(node, current);
      });
      /* Avoid the quadratic roots.some()/contains() scan. Large dashboard
         updates can enqueue hundreds of sibling/nested nodes on mobile. */
      var connectedRoots = new Set(roots.filter(function (node) {
        return node && node.isConnected;
      }));
      var topRoots = roots.filter(function (node) {
        if (!node || !node.isConnected) return false;
        for (var parent = node.parentNode; parent; parent = parent.parentNode) {
          if (connectedRoots.has(parent)) return false;
        }
        return true;
      });
      var dashboardTouched = false;
      topRoots.forEach(function (node) {
        if (node.nodeType === 1 || node.nodeType === 3) {
          translateRoot(node, current);
          if (node.nodeType === 1 && (node.matches('#dashboard, .dash-tile, .hwc-mobile-nav-btn') ||
              node.querySelector('.dash-tile, .hwc-mobile-nav-btn'))) dashboardTouched = true;
        }
      });
      if (dashboardTouched) translateDashboardMenu(current);
      attributeNodes.forEach(function (node) {
        if (node && node.isConnected && node.nodeType === 1) translateAttributes(node, current);
      });
    } finally {
      applying = false;
      observer.takeRecords();
      observer.observe(document.body, { childList: true, characterData: true, characterDataOldValue: true, attributes: true, attributeOldValue: true, attributeFilter: ['placeholder', 'title', 'aria-label', 'alt'], subtree: true });
    }
  }
  observer = new MutationObserver(function (records) {
    if (applying) return;
    records.forEach(function (record) {
      if (record.type === 'characterData') {
        var changedText = record.target;
        if (changedText.parentElement && changedText.parentElement.closest('.hwc-global-language-picker, .hwc-dashboard-language')) return;
        var rememberedText = originalNodes.get(changedText);
        if (typeof rememberedText === 'string') {
          var expectedText = current === 'en' ? rememberedText : translatePhrase(normalize(rememberedText), current);
          if (expectedText && record.oldValue === expectedText && changedText.nodeValue !== record.oldValue) {
            originalNodes.set(changedText, changedText.nodeValue);
          }
        }
        pendingTextNodes.add(changedText);
      } else if (record.type === 'attributes') {
        var changedElement = record.target;
        if (changedElement.closest && changedElement.closest('.hwc-global-language-picker, .hwc-dashboard-language')) return;
        var attrName = record.attributeName;
        var attrStore = originalAttributes.get(changedElement) || {};
        var previousAttr = record.oldValue;
        var rememberedAttr = attrStore[attrName];
        if (typeof rememberedAttr === 'string') {
          var expectedAttr = current === 'en' ? rememberedAttr : translatePhrase(normalize(rememberedAttr), current);
          if (expectedAttr && previousAttr === expectedAttr && changedElement.getAttribute(attrName) !== previousAttr) {
            attrStore[attrName] = changedElement.getAttribute(attrName);
            originalAttributes.set(changedElement, attrStore);
          }
        }
        pendingAttributes.add(changedElement);
      } else {
        record.addedNodes.forEach(function (node) {
          if (node.nodeType === 1 && node.closest && node.closest('.hwc-global-language-picker, .hwc-dashboard-language')) return;
          if (node.nodeType === 3 && node.parentElement && node.parentElement.closest('.hwc-global-language-picker, .hwc-dashboard-language')) return;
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
  observer.observe(document.body, { childList: true, characterData: true, characterDataOldValue: true, attributes: true, attributeOldValue: true, attributeFilter: ['placeholder', 'title', 'aria-label', 'alt'], subtree: true });

  var saved = 'en';
  try {
    var stored = localStorage.getItem('hewad-coin-language');
    if (supported.indexOf(stored) >= 0) saved = stored;
  } catch (_) {}
  /* The HTML selector defaults to English on every reload; localStorage is the source of truth. */
  captureOriginalRoot(document.body);
  applySiteLanguage(saved);
})();
