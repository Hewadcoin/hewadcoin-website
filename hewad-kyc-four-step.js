/* HEWAD COIN — approved four-step KYC flow and verification gates */
(function () {
  'use strict';
  const overlay = document.getElementById('kycScreen');
  if (!overlay) return;
  const KYC_LOCALE_DICTIONARY = {"en":{"kyc":"KYC verification","home":"Back to main page","congrats":"Congratulations!","pendingText":"Your KYC request was submitted successfully to the HEWAD COIN review team.","review24":"The review team will check your documents within 24 hours. You will be notified of the approval or rejection result.","approved":"Your identity is verified","pending":"Your identity request is under review","resubmit":"Submit KYC again","accountVerified":"Your account is verified and card features are active.","underReview":"Your request is under review.","reason":"Your previous request was rejected. Reason: ","support":"Contact support","correct":"You can correct your information and submit it again.","restart":"Submit another request","login":"Please log in to continue.","checking":"Checking KYC status…","wait":"Please wait. Do not close this page.","unavailable":"KYC information is unavailable","noResponse":"No response was received from the server. Please try again.","retry":"Try again","choose":"Choose an identity document","chooseHelp":"Choose your document type to add a member card.","nationalId":"Electronic national ID","passport":"Passport","verifyId":"Verify identity using your national ID","verifyPassport":"Verify identity using your passport","fourSteps":"4 steps","secure":"Your personal information and documents are stored securely.","identitySteps":"Four identity verification steps","personal":"Personal information","residence":"Residence information","photos":"Document photos","review":"Final review","hint1":"Enter your first name, last name, document number and date of birth exactly as shown on your document.","hint2":"Select your country and province carefully. They must match your current residence.","hint3":"Take a clear document photo and a recent selfie, or upload them from your gallery.","hint4":"Review all information and photos. Correct any mistakes, then submit your request.","documentNumber":"Document number or ID","firstName":"First name","lastName":"Last name","dob":"Date of birth","expiry":"Passport expiry date","country":"Country (enter in English)","province":"Province (enter in English)","district":"District (enter in English)","front":"Front photo","back":"Back photo","passportPage":"Passport information page photo","selfie":"Personal selfie","noPhoto":"No photo selected yet","passportHelp":"Only the page showing your name and photo","face":"Your face must be clearly visible","camera":"Take photo with camera","gallery":"Choose photo from gallery","imagesOnly":"Only JPG, PNG or WebP images; each image must be 10 MB or smaller.","documentType":"Document type","nationalIdShort":"National ID","afterReview":"After submission, an administrator will review your request. Your account is not verified until approval.","chooseEdit":"Choose a section to edit:","editPersonal":"Edit personal information","editResidence":"Edit residence information","editPhotos":"Edit document photos","confirmText":"I confirm that the information and documents above belong to me and are accurate.","previous":"Previous","next":"Next","submit":"Submit KYC request","edit":"Edit","required":"Complete the required information.","requiredValid":"Complete the required information correctly.","confirmError":"Please confirm this checkbox before submitting.","expiryFuture":"The passport expiry date must be in the future.","redFields":"Please complete the fields highlighted in red.","imageFormat":"The image must be JPG, PNG or WebP and no larger than 10 MB.","allPhotos":"Please upload all required photos.","submitting":"Submitting…","duplicate":"This national ID or passport number is already registered to another account. Each document can only be used for one account.","submitError":"KYC request could not be submitted: ","genericError":"We could not complete your request. Please try again.","photoReady":"Photo ready: "},"ps":{"kyc":"د KYC تصدیق","home":"اصلي صفحې ته","congrats":"مبارک مو شه!","pendingText":"ستاسو د KYC غوښتنه په بریالیتوب ثبت او د HEWAD COIN تخنیکي ټیم ته ولېږل شوه.","review24":"تخنیکي ټیم به ستاسو اسناد د راتلونکو ۲۴ ساعتونو په موده کې وارزوي. د تایید یا رد پایله به درته ښکاره شي.","approved":"✓ هویت مو تأیید شوی","pending":"⏳ د هویت غوښتنه تر ارزونې لاندې ده","resubmit":"د KYC بیا غوښتنه","accountVerified":"ستاسو حساب تصدیق شوی او د کارت اسانتیاوې فعالې دي.","underReview":"ستاسو غوښتنه تر ارزونې لاندې ده.","reason":"ستاسو پخوانۍ غوښتنه رد شوې ده. د رد دلیل: ","support":"له ملاتړ سره اړیکه ونیسئ","correct":"تاسو کولای شئ معلومات اصلاح او بیا یې ولېږئ.","restart":"بیا غوښتنه وکړئ","login":"Please log in to continue.","checking":"د KYC حالت کتل کېږي…","wait":"مهرباني وکړئ لږ انتظار وکړئ. پاڼه بنده نه ده.","unavailable":"د KYC معلومات نه ښکاري","noResponse":"د سرور له خوا ځواب ترلاسه نه شو. مهرباني وکړئ بیا هڅه وکړئ.","retry":"بیا هڅه وکړئ","choose":"د هویت سند انتخاب کړئ","chooseHelp":"د کارت اضافه کولو لپاره د خپل سند ډول وټاکئ.","nationalId":"برېښنايي تذکره","passport":"پاسپورټ","verifyId":"د تذکرې له لارې د هویت تصدیق","verifyPassport":"د پاسپورټ له لارې د هویت تصدیق","fourSteps":"۴ مرحلې ›","secure":"ستاسو شخصي معلومات او اسناد په خوندي ډول ساتل کېږي.","identitySteps":"د هویت د تایید څلور مرحلې","personal":"شخصي معلومات","residence":"د استوګنې معلومات","photos":"د اسنادو عکسونه","review":"وروستۍ بیاکتنه","hint1":"خپل نوم، تخلص، د سند شمېره او د زېږېدو نېټه د خپل سند مطابق ولیکئ.","hint2":"خپل هېواد او ولایت په دقت وټاکئ؛ معلومات باید له اوسني استوګنځي سره سمون ولري.","hint3":"د سند روښانه عکس او یوه تازه سلفي واخلئ یا یې له ګالرۍ پورته کړئ.","hint4":"خپل ټول معلومات او عکسونه وګورئ. که تېروتنه وي اصلاح یې کړئ، که سم وي غوښتنه وسپارئ.","documentNumber":"د سند شمېره یا ID","firstName":"نوم","lastName":"تخلص","dob":"د زېږېدو نېټه","expiry":"د پاسپورټ د ختمېدو نېټه","country":"هېواد (په انګلیسي یې ولیکئ)","province":"ولایت (په انګلیسي یې ولیکئ)","district":"ولسوالۍ (په انګلیسي یې ولیکئ)","front":"مخکینی عکس","back":"شاتنی عکس","passportPage":"د معلوماتو لرونکې پاڼې عکس","selfie":"شخصي سلفي","noPhoto":"تر اوسه عکس نه دی ټاکل شوی","passportHelp":"یوازې هغه پاڼه چې نوم او عکس پکې وي","face":"مخ باید روښانه ښکاره وي","camera":"د کمرې له لارې عکس","gallery":"له ګالرۍ عکس","imagesOnly":"یوازې JPG، PNG یا WebP عکسونه؛ هر عکس باید تر ۱۰ MB زیات نه وي.","documentType":"د سند ډول","nationalIdShort":"د تذکرې ID","afterReview":"د لېږلو وروسته به اډمین ستاسو غوښتنه وارزوي. تر تأیید مخکې حساب تصدیق شوی نه وي.","chooseEdit":"د اصلاح لپاره برخه وټاکئ:","editPersonal":"✏️ شخصي معلومات اصلاح کړئ","editResidence":"✏️ د استوګنې معلومات اصلاح کړئ","editPhotos":"✏️ د اسنادو عکسونه اصلاح کړئ","confirmText":"زه تاییدوم چې پورته معلومات او اسناد زما خپل دي او ټول صحیح دي.","previous":"مخکینۍ صفحه","next":"بلې صفحې ته","submit":"🟢 د KYC غوښتنه وسپارئ","edit":"✏️ اصلاح","required":"دا اړین معلومات ډک کړئ.","requiredValid":"دا اړین معلومات په سمه توګه ډک کړئ.","confirmError":"Please confirm this checkbox before submitting.","expiryFuture":"د پاسپورټ د ختمېدو نېټه باید راتلونکې نېټه وي.","redFields":"مهرباني وکړئ سور رنګ شوې برخه بشپړه کړئ.","imageFormat":"عکس باید JPG، PNG یا WebP وي او تر ۱۰ MB زیات نه وي.","allPhotos":"مهرباني وکړئ ټول اړین عکسونه پورته کړئ.","submitting":"لېږل کېږي…","duplicate":"دا د تذکرې یا پاسپورټ شمېره له مخکې د بل حساب لپاره ثبت شوې ده. هر سند یوازې د یوه حساب لپاره کارېدلی شي.","submitError":"د KYC غوښتنه ونه لېږل شوه: ","genericError":"غوښتنه بشپړه نه شوه. مهرباني وکړئ بیا هڅه وکړئ.","photoReady":"عکس چمتو دی: "},"fa":{"kyc":"تأیید KYC","home":"بازگشت به صفحه اصلی","congrats":"تبریک می‌گوییم!","pendingText":"درخواست KYC شما با موفقیت ثبت و برای بررسی به تیم HEWAD COIN ارسال شد.","review24":"تیم بررسی اسناد شما را طی ۲۴ ساعت آینده بررسی می‌کند. نتیجه تأیید یا رد به شما نمایش داده می‌شود.","approved":"هویت شما تأیید شده است","pending":"درخواست هویت شما در حال بررسی است","resubmit":"ارسال دوباره درخواست KYC","accountVerified":"حساب شما تأیید شده و امکانات کارت فعال است.","underReview":"درخواست شما در حال بررسی است.","reason":"درخواست قبلی شما رد شده است. دلیل رد: ","support":"با پشتیبانی تماس بگیرید","correct":"می‌توانید اطلاعات را اصلاح و دوباره ارسال کنید.","restart":"ارسال دوباره درخواست","login":"برای ادامه لطفاً وارد حساب شوید.","checking":"در حال بررسی وضعیت KYC…","wait":"لطفاً کمی صبر کنید. این صفحه را نبندید.","unavailable":"اطلاعات KYC در دسترس نیست","noResponse":"پاسخی از سرور دریافت نشد. لطفاً دوباره تلاش کنید.","retry":"تلاش دوباره","choose":"سند هویت را انتخاب کنید","chooseHelp":"برای افزودن کارت عضویت، نوع سند خود را انتخاب کنید.","nationalId":"تذکره الکترونیکی","passport":"گذرنامه","verifyId":"تأیید هویت با تذکره","verifyPassport":"تأیید هویت با گذرنامه","fourSteps":"۴ مرحله","secure":"اطلاعات شخصی و اسناد شما به‌صورت امن نگهداری می‌شوند.","identitySteps":"چهار مرحله تأیید هویت","personal":"اطلاعات شخصی","residence":"اطلاعات محل سکونت","photos":"تصاویر اسناد","review":"بازبینی نهایی","hint1":"نام، نام خانوادگی، شماره سند و تاریخ تولد را دقیقاً مطابق سند خود وارد کنید.","hint2":"کشور و ولایت خود را با دقت انتخاب کنید؛ اطلاعات باید با محل سکونت فعلی شما مطابقت داشته باشد.","hint3":"از سند عکس واضح و یک سلفی تازه بگیرید یا آن‌ها را از گالری بارگذاری کنید.","hint4":"تمام اطلاعات و عکس‌ها را بررسی کنید. اشتباهات را اصلاح کنید و سپس درخواست را ارسال کنید.","documentNumber":"شماره سند یا شناسه","firstName":"نام","lastName":"نام خانوادگی","dob":"تاریخ تولد","expiry":"تاریخ انقضای گذرنامه","country":"کشور (به انگلیسی وارد کنید)","province":"ولایت (به انگلیسی وارد کنید)","district":"ولسوالی (به انگلیسی وارد کنید)","front":"عکس روی سند","back":"عکس پشت سند","passportPage":"عکس صفحه اطلاعات گذرنامه","selfie":"سلفی شخصی","noPhoto":"هنوز عکسی انتخاب نشده است","passportHelp":"فقط صفحه‌ای که نام و عکس در آن دیده می‌شود","face":"چهره باید واضح دیده شود","camera":"گرفتن عکس با دوربین","gallery":"انتخاب عکس از گالری","imagesOnly":"فقط تصاویر JPG، PNG یا WebP مجاز است؛ اندازه هر عکس حداکثر ۱۰ مگابایت باشد.","documentType":"نوع سند","nationalIdShort":"شناسه تذکره","afterReview":"پس از ارسال، مدیر درخواست شما را بررسی می‌کند. حساب تا زمان تأیید، تأییدشده محسوب نمی‌شود.","chooseEdit":"بخشی را برای اصلاح انتخاب کنید:","editPersonal":"اصلاح اطلاعات شخصی","editResidence":"اصلاح اطلاعات محل سکونت","editPhotos":"اصلاح عکس‌های اسناد","confirmText":"تأیید می‌کنم که اطلاعات و اسناد بالا متعلق به من است و همه موارد صحیح هستند.","previous":"صفحه قبلی","next":"صفحه بعد","submit":"ارسال درخواست KYC","edit":"اصلاح","required":"اطلاعات ضروری را تکمیل کنید.","requiredValid":"اطلاعات ضروری را به‌درستی تکمیل کنید.","confirmError":"پیش از ارسال باید این گزینه را تأیید کنید.","expiryFuture":"تاریخ انقضای گذرنامه باید در آینده باشد.","redFields":"لطفاً بخش‌های مشخص‌شده با رنگ سرخ را تکمیل کنید.","imageFormat":"عکس باید JPG، PNG یا WebP و حداکثر ۱۰ مگابایت باشد.","allPhotos":"لطفاً همه عکس‌های ضروری را بارگذاری کنید.","submitting":"در حال ارسال…","duplicate":"این شماره تذکره یا گذرنامه قبلاً برای حساب دیگری ثبت شده است. هر سند فقط برای یک حساب قابل استفاده است.","submitError":"درخواست KYC ارسال نشد: ","genericError":"درخواست انجام نشد. لطفاً دوباره تلاش کنید.","photoReady":"عکس آماده است: "},"ar":{"kyc":"التحقق من KYC","home":"العودة إلى الصفحة الرئيسية","congrats":"تهانينا!","pendingText":"تم تسجيل طلب KYC بنجاح وإرساله إلى فريق مراجعة HEWAD COIN.","review24":"سيراجع فريق التحقق مستنداتك خلال ٢٤ ساعة القادمة. وستظهر لك نتيجة القبول أو الرفض.","approved":"تم التحقق من هويتك","pending":"طلب التحقق من هويتك قيد المراجعة","resubmit":"إعادة تقديم طلب KYC","accountVerified":"تم التحقق من حسابك وأصبحت مزايا البطاقة نشطة.","underReview":"طلبك قيد المراجعة.","reason":"تم رفض طلبك السابق. سبب الرفض: ","support":"تواصل مع الدعم","correct":"يمكنك تصحيح معلوماتك وإرسالها مرة أخرى.","restart":"إرسال طلب جديد","login":"يرجى تسجيل الدخول للمتابعة.","checking":"جارٍ التحقق من حالة KYC…","wait":"يرجى الانتظار قليلاً. لا تغلق هذه الصفحة.","unavailable":"معلومات KYC غير متاحة","noResponse":"لم نتلقَّ استجابة من الخادم. يرجى المحاولة مرة أخرى.","retry":"حاول مرة أخرى","choose":"اختر وثيقة إثبات الهوية","chooseHelp":"اختر نوع الوثيقة لإضافة بطاقة العضوية.","nationalId":"الهوية الوطنية الإلكترونية","passport":"جواز السفر","verifyId":"التحقق من الهوية باستخدام الهوية الوطنية","verifyPassport":"التحقق من الهوية باستخدام جواز السفر","fourSteps":"٤ خطوات","secure":"يتم حفظ معلوماتك الشخصية ومستنداتك بأمان.","identitySteps":"أربع خطوات للتحقق من الهوية","personal":"المعلومات الشخصية","residence":"معلومات الإقامة","photos":"صور المستندات","review":"المراجعة النهائية","hint1":"أدخل اسمك واسم العائلة ورقم الوثيقة وتاريخ الميلاد تماماً كما تظهر في وثيقتك.","hint2":"اختر بلدك وولايتك بعناية؛ يجب أن تتطابق المعلومات مع مكان إقامتك الحالي.","hint3":"التقط صورة واضحة للوثيقة وصورة شخصية حديثة، أو ارفعهما من المعرض.","hint4":"راجع جميع المعلومات والصور. صحح أي خطأ ثم أرسل طلبك.","documentNumber":"رقم الوثيقة أو المعرّف","firstName":"الاسم","lastName":"اسم العائلة","dob":"تاريخ الميلاد","expiry":"تاريخ انتهاء جواز السفر","country":"البلد (أدخل الاسم بالإنجليزية)","province":"الولاية (أدخل الاسم بالإنجليزية)","district":"المنطقة (أدخل الاسم بالإنجليزية)","front":"صورة الوجه الأمامي","back":"صورة الوجه الخلفي","passportPage":"صورة صفحة بيانات جواز السفر","selfie":"صورة شخصية","noPhoto":"لم يتم اختيار صورة بعد","passportHelp":"الصفحة التي تحتوي على الاسم والصورة فقط","face":"يجب أن يكون الوجه واضحاً","camera":"التقاط صورة بالكاميرا","gallery":"اختيار صورة من المعرض","imagesOnly":"يُسمح فقط بصور JPG أو PNG أو WebP، وبحجم لا يتجاوز ١٠ ميغابايت لكل صورة.","documentType":"نوع الوثيقة","nationalIdShort":"رقم الهوية الوطنية","afterReview":"بعد الإرسال، سيراجع المسؤول طلبك. لن يتم التحقق من الحساب قبل الموافقة.","chooseEdit":"اختر القسم الذي تريد تعديله:","editPersonal":"تعديل المعلومات الشخصية","editResidence":"تعديل معلومات الإقامة","editPhotos":"تعديل صور المستندات","confirmText":"أؤكد أن المعلومات والمستندات أعلاه تخصني وأنها صحيحة.","previous":"الصفحة السابقة","next":"الصفحة التالية","submit":"إرسال طلب KYC","edit":"تعديل","required":"يرجى إكمال المعلومات المطلوبة.","requiredValid":"يرجى إدخال المعلومات المطلوبة بشكل صحيح.","confirmError":"يرجى تأكيد مربع الاختيار هذا قبل الإرسال.","expiryFuture":"يجب أن يكون تاريخ انتهاء جواز السفر في المستقبل.","redFields":"يرجى إكمال الحقول المحددة باللون الأحمر.","imageFormat":"يجب أن تكون الصورة JPG أو PNG أو WebP وألا يتجاوز حجمها ١٠ ميغابايت.","allPhotos":"يرجى تحميل جميع الصور المطلوبة.","submitting":"جارٍ الإرسال…","duplicate":"رقم الهوية الوطنية أو جواز السفر مسجل مسبقاً لحساب آخر. لا يمكن استخدام الوثيقة إلا لحساب واحد.","submitError":"تعذر إرسال طلب KYC: ","genericError":"تعذر إكمال الطلب. يرجى المحاولة مرة أخرى.","photoReady":"الصورة جاهزة: "}};
  const KYC_PASHTO_KEYS = {"د KYC تصدیق":"kyc","اصلي صفحې ته":"home","مبارک مو شه!":"congrats","ستاسو د KYC غوښتنه په بریالیتوب ثبت او د HEWAD COIN تخنیکي ټیم ته ولېږل شوه.":"pendingText","تخنیکي ټیم به ستاسو اسناد د راتلونکو ۲۴ ساعتونو په موده کې وارزوي. د تایید یا رد پایله به درته ښکاره شي.":"review24","✓ هویت مو تأیید شوی":"approved","⏳ د هویت غوښتنه تر ارزونې لاندې ده":"pending","د KYC بیا غوښتنه":"resubmit","ستاسو حساب تصدیق شوی او د کارت اسانتیاوې فعالې دي.":"accountVerified","ستاسو غوښتنه تر ارزونې لاندې ده.":"underReview","ستاسو پخوانۍ غوښتنه رد شوې ده. د رد دلیل: ":"reason","له ملاتړ سره اړیکه ونیسئ":"support","تاسو کولای شئ معلومات اصلاح او بیا یې ولېږئ.":"correct","بیا غوښتنه وکړئ":"restart","Please log in to continue.":"login","د KYC حالت کتل کېږي…":"checking","مهرباني وکړئ لږ انتظار وکړئ. پاڼه بنده نه ده.":"wait","د KYC معلومات نه ښکاري":"unavailable","د سرور له خوا ځواب ترلاسه نه شو. مهرباني وکړئ بیا هڅه وکړئ.":"noResponse","بیا هڅه وکړئ":"retry","د هویت سند انتخاب کړئ":"choose","د کارت اضافه کولو لپاره د خپل سند ډول وټاکئ.":"chooseHelp","برېښنايي تذکره":"nationalId","پاسپورټ":"passport","د تذکرې له لارې د هویت تصدیق":"verifyId","د پاسپورټ له لارې د هویت تصدیق":"verifyPassport","۴ مرحلې ›":"fourSteps","ستاسو شخصي معلومات او اسناد په خوندي ډول ساتل کېږي.":"secure","د هویت د تایید څلور مرحلې":"identitySteps","شخصي معلومات":"personal","د استوګنې معلومات":"residence","د اسنادو عکسونه":"photos","وروستۍ بیاکتنه":"review","خپل نوم، تخلص، د سند شمېره او د زېږېدو نېټه د خپل سند مطابق ولیکئ.":"hint1","خپل هېواد او ولایت په دقت وټاکئ؛ معلومات باید له اوسني استوګنځي سره سمون ولري.":"hint2","د سند روښانه عکس او یوه تازه سلفي واخلئ یا یې له ګالرۍ پورته کړئ.":"hint3","خپل ټول معلومات او عکسونه وګورئ. که تېروتنه وي اصلاح یې کړئ، که سم وي غوښتنه وسپارئ.":"hint4","د سند شمېره یا ID":"documentNumber","نوم":"firstName","تخلص":"lastName","د زېږېدو نېټه":"dob","د پاسپورټ د ختمېدو نېټه":"expiry","هېواد (په انګلیسي یې ولیکئ)":"country","ولایت (په انګلیسي یې ولیکئ)":"province","ولسوالۍ (په انګلیسي یې ولیکئ)":"district","مخکینی عکس":"front","شاتنی عکس":"back","د معلوماتو لرونکې پاڼې عکس":"passportPage","شخصي سلفي":"selfie","تر اوسه عکس نه دی ټاکل شوی":"noPhoto","یوازې هغه پاڼه چې نوم او عکس پکې وي":"passportHelp","مخ باید روښانه ښکاره وي":"face","د کمرې له لارې عکس":"camera","له ګالرۍ عکس":"gallery","یوازې JPG، PNG یا WebP عکسونه؛ هر عکس باید تر ۱۰ MB زیات نه وي.":"imagesOnly","د سند ډول":"documentType","د تذکرې ID":"nationalIdShort","د لېږلو وروسته به اډمین ستاسو غوښتنه وارزوي. تر تأیید مخکې حساب تصدیق شوی نه وي.":"afterReview","د اصلاح لپاره برخه وټاکئ:":"chooseEdit","✏️ شخصي معلومات اصلاح کړئ":"editPersonal","✏️ د استوګنې معلومات اصلاح کړئ":"editResidence","✏️ د اسنادو عکسونه اصلاح کړئ":"editPhotos","زه تاییدوم چې پورته معلومات او اسناد زما خپل دي او ټول صحیح دي.":"confirmText","مخکینۍ صفحه":"previous","بلې صفحې ته":"next","🟢 د KYC غوښتنه وسپارئ":"submit","✏️ اصلاح":"edit","دا اړین معلومات ډک کړئ.":"required","دا اړین معلومات په سمه توګه ډک کړئ.":"requiredValid","Please confirm this checkbox before submitting.":"confirmError","د پاسپورټ د ختمېدو نېټه باید راتلونکې نېټه وي.":"expiryFuture","مهرباني وکړئ سور رنګ شوې برخه بشپړه کړئ.":"redFields","عکس باید JPG، PNG یا WebP وي او تر ۱۰ MB زیات نه وي.":"imageFormat","مهرباني وکړئ ټول اړین عکسونه پورته کړئ.":"allPhotos","لېږل کېږي…":"submitting","دا د تذکرې یا پاسپورټ شمېره له مخکې د بل حساب لپاره ثبت شوې ده. هر سند یوازې د یوه حساب لپاره کارېدلی شي.":"duplicate","د KYC غوښتنه ونه لېږل شوه: ":"submitError","غوښتنه بشپړه نه شوه. مهرباني وکړئ بیا هڅه وکړئ.":"genericError","عکس چمتو دی: ":"photoReady"};
  Object.assign(KYC_PASHTO_KEYS, {"تذکرې":"nationalId","د تذکرې تصدیق":"verifyId","د پاسپورټ تصدیق":"verifyPassport","د تذکرې شمېره یا ID":"documentNumber","د پاسپورټ شمېره یا ID":"documentNumber","هېواد (په انګلیسي یې ولیکئ)":"country","ولایت (په انګلیسي یې ولیکئ)":"province","ولسوالۍ (په انګلیسي یې ولیکئ)":"district","د تذکرې مخ":"front","د تذکرې شا":"back","د تذکرې ID":"nationalIdShort","د پاسپورټ شمېره":"documentNumber","اصلي صفحې ته":"home","KYC verification":"kyc","دا عکس اړین دی":"required","د تایید نښه حتمي ده":"confirmError"});
  Object.assign(KYC_LOCALE_DICTIONARY.en,{tazkiraTitle:'National ID verification',passportTitle:'Passport verification',documentNumberTazkira:'National ID number',documentNumberPassport:'Passport number'});
  Object.assign(KYC_LOCALE_DICTIONARY.ps,{tazkiraTitle:'د تذکرې تصدیق',passportTitle:'د پاسپورټ تصدیق',documentNumberTazkira:'د تذکرې شمېره',documentNumberPassport:'د پاسپورټ شمېره'});
  Object.assign(KYC_LOCALE_DICTIONARY.fa,{tazkiraTitle:'تأیید تذکره',passportTitle:'تأیید گذرنامه',documentNumberTazkira:'شماره تذکره',documentNumberPassport:'شماره گذرنامه'});
  Object.assign(KYC_LOCALE_DICTIONARY.ar,{tazkiraTitle:'التحقق من الهوية الوطنية',passportTitle:'التحقق من جواز السفر',documentNumberTazkira:'رقم الهوية الوطنية',documentNumberPassport:'رقم جواز السفر'});
  Object.assign(KYC_PASHTO_KEYS,{"د سند ډول":"documentType","د ختمېدو نېټه":"expiry","یوازې JPG، PNG یا WebP عکسونه؛ هر عکس تر ۱۰ MB پورې.":"imagesOnly","📷 د کمرې له لارې عکس":"camera","🖼 له ګالرۍ عکس":"gallery","د لېږلو وروسته به اډمین ستاسو غوښتنه وارزوي. تر تأیید مخکې حساب تصدیق شوی نه وي.":"afterReview","د اصلاح لپاره برخه وټاکئ:":"chooseEdit","✏️ شخصي معلومات اصلاح کړئ":"editPersonal","✏️ د استوګنې معلومات اصلاح کړئ":"editResidence","✏️ د اسنادو عکسونه اصلاح کړئ":"editPhotos","زه تاییدوم چې پورته معلومات او اسناد زما خپل دي او ټول صحیح دي.":"confirmText","✏️ اصلاح":"edit","🟢 د KYC غوښتنه وسپارئ":"submit","مخکینۍ صفحه":"previous","بلې صفحې ته":"next","د معلوماتو لرونکې پاڼې عکس":"passportPage","شخصي سلفي":"selfie","د تذکرې مخ":"front","د تذکرې شا":"back","هېواد":"country","ولایت":"province","ولسوالۍ":"district","د ختمېدو نېټه":"expiry","سلفي عکس":"selfie","وروستۍ بیاکتنه":"review"});
  if (window.HWC_I18N) window.HWC_I18N.register('kyc', KYC_LOCALE_DICTIONARY);
  const kycT = key => window.HWC_I18N ? window.HWC_I18N.t(key) : KYC_LOCALE_DICTIONARY.en[key];
  const kycDir = () => document.documentElement.dir || 'ltr';
  const countryCodes = 'AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW'.split(' ');
  const regionNames = new Intl.DisplayNames(['en'], {type:'region'});
  const countries = countryCodes.map(code=>regionNames.of(code)).filter(Boolean).sort((a,b)=>a.localeCompare(b));
  const countryCodeFor = name => countryCodes.find(code=>regionNames.of(code).toLowerCase()===String(name||'').trim().toLowerCase());
  const flagForCountry = name => { const code=countryCodeFor(name); return code ? String.fromCodePoint(...[...code].map(ch=>127397+ch.charCodeAt(0))) : ''; };
  const dialCodes = {'Afghanistan':'+93','Pakistan':'+92','India':'+91','Iran':'+98','United Arab Emirates':'+971','Saudi Arabia':'+966','Turkey':'+90','United States':'+1','United Kingdom':'+44','Canada':'+1','Australia':'+61','Germany':'+49','France':'+33','China':'+86','Russia':'+7','Qatar':'+974','Kuwait':'+965','Oman':'+968','Bahrain':'+973','Malaysia':'+60','Indonesia':'+62','Bangladesh':'+880','Nepal':'+977'};
  const countryFlags = {'Afghanistan':'🇦🇫','Pakistan':'🇵🇰','India':'🇮🇳','Iran':'🇮🇷','United Arab Emirates':'🇦🇪','Saudi Arabia':'🇸🇦','Turkey':'🇹🇷','United States':'🇺🇸','United Kingdom':'🇬🇧','Canada':'🇨🇦','Australia':'🇦🇺','Germany':'🇩🇪','France':'🇫🇷','China':'🇨🇳','Russia':'🇷🇺','Qatar':'🇶🇦','Kuwait':'🇰🇼','Oman':'🇴🇲','Bahrain':'🇧🇭','Malaysia':'🇲🇾','Indonesia':'🇮🇩','Bangladesh':'🇧🇩','Nepal':'🇳🇵'};
  const provinces = ['Badakhshan','Badghis','Baghlan','Balkh','Bamyan','Daykundi','Farah','Faryab','Ghazni','Ghor','Helmand','Herat','Jowzjan','Kabul','Kandahar','Kapisa','Khost','Kunar','Kunduz','Laghman','Logar','Nangarhar','Nimroz','Nuristan','Paktia','Paktika','Panjshir','Parwan','Samangan','Sar-e Pol','Takhar','Uruzgan','Wardak','Zabul'];
  const state = {type:'',step:1,values:{},files:{},previewUrls:{},submitting:false,editing:false};
  function clearKycFiles(){Object.values(state.previewUrls).forEach(url=>URL.revokeObjectURL(url));state.files={};state.previewUrls={};}
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const status = () => String(window.HEWAD_KYC_STATUS || 'not_verified');
  const isApproved = () => status() === 'approved';

  const style = document.createElement('style');
  style.id = 'hwc-kyc-four-step-styles';
  style.textContent = '#kycScreen{z-index:100000;padding:12px 10px;align-items:flex-start;background:rgba(2,7,8,.82);backdrop-filter:blur(7px)}#kycScreen .hwc-kyc-premium-panel{width:min(100%,520px);padding:15px 14px 18px;border:1px solid #d3b45d;border-radius:20px;background:var(--hwc-card,#151a20);color:var(--hwc-text,#f4f1e9);box-shadow:0 22px 70px #0009}.hwc-kyc-topline{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}.hwc-kyc-topline b{font-size:11px;letter-spacing:1.6px;color:#d9b75c}.hwc-kyc-home{border:0;background:transparent;color:#d9b75c;font-size:11px;font-weight:800;padding:6px 0}.hwc-kyc-green-card{min-height:112px;border-radius:15px;padding:13px 15px;background:linear-gradient(135deg,#176044,#0c382b 72%,#102b24);color:#fff;box-shadow:inset 0 1px #ffffff30,0 8px 20px #0003}.hwc-kyc-green-card h3{margin:0 0 5px;color:#fff;font-size:16px;letter-spacing:0}.hwc-kyc-green-card p{margin:0;color:#dcece4;font-size:10px;line-height:1.5}.hwc-kyc-steps{display:flex;align-items:center;gap:7px;margin-top:12px}.hwc-kyc-steps span{width:23px;height:23px;flex:0 0 23px;border-radius:50%;display:grid;place-items:center;background:#ffffff25;color:#fff;font-size:10px;font-weight:900}.hwc-kyc-steps span.active{background:#f2c94c;color:#1b1b1b}.hwc-kyc-steps span.complete{background:#25a66b;color:#fff}.hwc-kyc-steps i{height:2px;flex:1;background:#ffffff35}.hwc-kyc-body{padding:12px 2px 0}.hwc-kyc-body h4{margin:3px 0 8px;font-size:14px;color:var(--hwc-text,#f4f1e9)}.hwc-kyc-help{margin:0 0 10px;color:var(--hwc-muted,#aab1bc);font-size:10px;line-height:1.55}.hwc-kyc-body label{display:block;margin:10px 0;color:var(--hwc-text,#e8e8e8);font-size:11px;font-weight:750}.hwc-kyc-body input,.hwc-kyc-body select{box-sizing:border-box;width:100%;margin-top:5px;padding:11px 12px;border:1px solid var(--hwc-border,#454b55);border-radius:10px;background:var(--hwc-input-bg,#10151b);color:var(--hwc-text,#fff);font:inherit;font-size:12px}.hwc-kyc-body input[type=file]{padding:9px;font-size:10px}.hwc-kyc-file-camera,.hwc-kyc-file-gallery{display:none!important}.hwc-kyc-photo-grid{display:grid;grid-template-columns:1fr!important;gap:16px}.hwc-kyc-photo{width:100%;box-sizing:border-box;padding:16px;border:1px solid #b99743;border-radius:16px;background:linear-gradient(145deg,#c9a33a12,#c9a33a05)}.hwc-kyc-photo b{font-size:14px;margin-bottom:10px}.hwc-kyc-photo small{font-size:11px;min-height:0}.hwc-kyc-photo-preview{display:flex;align-items:center;justify-content:center;width:100%;height:230px;margin:10px 0 12px;overflow:hidden;border:1px dashed #a78a42;border-radius:13px;background:#0c1218;color:var(--hwc-muted,#aab1bc)}.hwc-kyc-photo-preview img{display:block;width:100%;height:100%;object-fit:contain}.hwc-kyc-photo-actions button{min-height:46px;font-size:12px}.hwc-country-suggestions{display:grid;gap:5px;margin-top:6px;max-height:190px;overflow:auto}.hwc-country-suggestions button{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;border:1px solid var(--hwc-border,#454b55);border-radius:9px;background:var(--hwc-card-2,#1c232b);color:var(--hwc-text,#fff);text-align:left;font-size:12px}.hwc-country-flag{font-size:20px}.hwc-kyc-photo{min-width:0;padding:10px 7px;border:1px dashed #a78a42;border-radius:11px;background:#c9a33a0b}.hwc-kyc-photo b{display:block;margin-bottom:5px;font-size:10px;color:#d8b85d}.hwc-kyc-photo small{display:block;min-height:26px;color:var(--hwc-muted,#aab1bc);font-size:9px;line-height:1.35}.hwc-kyc-actions{display:flex;gap:9px;margin-top:15px}.hwc-kyc-actions button{flex:1;min-width:0;border:0;border-radius:11px;padding:12px 9px;font-size:11px;font-weight:900;cursor:pointer}.hwc-kyc-yellow{background:linear-gradient(135deg,#ffe28a,#d6a52c);color:#241b08;box-shadow:0 5px 14px #c99b2933}.hwc-kyc-back{background:transparent;border:1px solid var(--hwc-border,#454b55)!important;color:var(--hwc-text,#e9e9e9)}.hwc-kyc-choice{display:flex;align-items:center;gap:12px;width:100%;margin:10px 0;padding:14px;border:1px solid var(--hwc-border,#414751);border-radius:14px;background:var(--hwc-card-2,#1c232b);color:var(--hwc-text,#fff);text-align:left}.hwc-kyc-choice-icon{width:48px;height:48px;flex:0 0 48px;display:grid;place-items:center;border-radius:13px;background:#c69b2b20;color:#e3c16a;font-size:25px}.hwc-kyc-choice-copy{flex:1;min-width:0}.hwc-kyc-choice-copy b{display:block;font-size:12px}.hwc-kyc-choice-copy small{display:block;margin-top:4px;color:var(--hwc-muted,#aab1bc);font-size:10px}.hwc-kyc-choice-count{font-size:9px;color:#d8b75c;font-weight:800}.hwc-kyc-review{display:grid;gap:7px}.hwc-kyc-review-row{display:flex;justify-content:space-between;gap:10px;padding:9px 10px;border:1px solid var(--hwc-border,#414751);border-radius:9px;font-size:10px}.hwc-kyc-review-row span{color:var(--hwc-muted,#aab1bc)}.hwc-kyc-review-row b{max-width:62%;text-align:right;overflow-wrap:anywhere}.hwc-kyc-status{padding:20px 12px;text-align:center;border:1px solid #c59a3c55;border-radius:14px;background:#c59a3c0d}.hwc-kyc-status strong{display:block;margin-bottom:7px;color:#e4c56d;font-size:15px}.hwc-kyc-status p{margin:0;color:var(--hwc-muted,#aab1bc);font-size:11px;line-height:1.6}.hwc-country-dial{min-width:42px;height:27px;padding:0 9px;display:inline-flex;align-items:center;justify-content:center;border-radius:7px;border:1px solid #f1d27a;background:linear-gradient(135deg,#f9e5a0,#b17b13 50%,#fff0ac);color:#251a08;font-size:10px;font-weight:900}.hwc-copy[hidden]{display:none!important}body.theme-light #kycScreen .hwc-kyc-premium-panel{background:#fff;color:#202630}body.theme-light .hwc-kyc-body h4,body.theme-light .hwc-kyc-body label{color:#202630}body.theme-light .hwc-kyc-body input,body.theme-light .hwc-kyc-body select{background:#f7f8fa;color:#202630;border-color:#d9dde4}body.theme-light .hwc-kyc-choice{background:#f8f9fb;color:#202630;border-color:#e0e3e8}body.theme-light .hwc-kyc-review-row{border-color:#e0e3e8}@media(max-width:370px){.hwc-kyc-photo-grid{grid-template-columns:1fr!important}.hwc-kyc-photo small{min-height:0}.hwc-kyc-green-card{min-height:106px}.hwc-kyc-photo-preview{height:210px}}#kycScreen{position:fixed!important;inset:0!important;width:100vw;height:100vh;height:100dvh;padding:0!important;align-items:stretch!important;justify-content:stretch!important;overflow-y:auto;overflow-x:hidden}#kycScreen .hwc-kyc-premium-panel{box-sizing:border-box;width:100%!important;max-width:none!important;min-height:100vh;min-height:100dvh;height:auto;border:0;border-radius:0;padding:calc(14px + env(safe-area-inset-top)) 16px calc(18px + env(safe-area-inset-bottom));box-shadow:none;overflow:visible}.hwc-kyc-topline{flex:0 0 auto}.hwc-kyc-green-card{width:100%;box-sizing:border-box}.hwc-kyc-step-help{margin-top:12px;padding:12px 14px;border:1px solid var(--hwc-border,#414751);border-radius:12px;background:var(--hwc-card-2,#1c232b)}.hwc-kyc-step-help b{display:block;margin-bottom:5px;color:#d8b75c;font-size:12px}.hwc-kyc-step-help p{margin:0;color:var(--hwc-muted,#aab1bc);font-size:11px;line-height:1.65}.hwc-kyc-photo-actions{display:flex;gap:7px;margin-top:9px}.hwc-kyc-photo-actions button{flex:1;padding:9px 6px;border:1px solid #b99743;border-radius:9px;background:#c69b2b18;color:var(--hwc-text,#fff);font-size:10px;font-weight:800}.hwc-kyc-photo small.hwc-uploaded{color:#39b979;font-weight:800}.hwc-kyc-photo small.hwc-uploaded:before{content:"✓ ";font-size:14px}.hwc-kyc-review-photo{display:flex;align-items:center;gap:10px;padding:8px;border:1px solid var(--hwc-border,#414751);border-radius:10px}.hwc-kyc-review-photo img{width:58px;height:58px;object-fit:cover;border-radius:8px;background:#222}.hwc-kyc-review-photo b{font-size:10px;overflow-wrap:anywhere}.hwc-kyc-confirm{display:flex!important;align-items:flex-start;gap:9px;padding:12px;border:1px solid #299a66;border-radius:10px;background:#16834b12;font-size:11px!important;line-height:1.5}.hwc-kyc-confirm input{width:18px!important;height:18px!important;flex:0 0 18px;margin:0!important;accent-color:#25a66b}.hwc-kyc-submit{background:linear-gradient(135deg,#25a66b,#117448);color:#fff;box-shadow:0 5px 14px #16834b33}.hwc-kyc-edit{background:transparent;border:1px solid #d3b45d!important;color:#d8b75c}.hwc-kyc-edit-options{display:grid;grid-template-columns:1fr;gap:8px;margin-top:12px}.hwc-kyc-edit-options button{padding:12px;border:1px solid var(--hwc-border,#454b55);border-radius:10px;background:var(--hwc-card-2,#1c232b);color:var(--hwc-text,#fff);font-weight:800;text-align:right}@media(min-width:700px){#kycScreen .hwc-kyc-premium-panel{padding-left:clamp(24px,6vw,90px);padding-right:clamp(24px,6vw,90px)}.hwc-kyc-body,.hwc-kyc-step-help{max-width:1100px;width:100%;margin-left:auto;margin-right:auto}.hwc-kyc-green-card{max-width:1100px;margin-left:auto;margin-right:auto}.hwc-kyc-photo-grid{grid-template-columns:1fr!important}.hwc-kyc-photo-preview{height:300px}}';
  style.textContent += '#kycScreen #hwcCountryFlagPreview,.hwc-country-flag{display:none!important}.hwc-kyc-body input.hwc-kyc-invalid,.hwc-kyc-body select.hwc-kyc-invalid{border:1px solid #ef4444!important;box-shadow:0 0 0 2px #ef444433!important;background:#2b1114!important}.hwc-kyc-body label.hwc-kyc-label-invalid{color:#ff7777!important}.hwc-kyc-error-hint{display:block!important;color:#ff6868!important;font-size:10px!important;font-weight:850!important;margin-top:5px!important;text-align:right!important}.hwc-kyc-celebration{position:relative;overflow:hidden;text-align:center;padding:22px 14px;margin-bottom:12px;border:1px solid rgba(255,196,0,.35);border-radius:16px;background:rgba(255,196,0,.07)}.hwc-kyc-party{font-size:38px;display:block;margin-bottom:8px}.hwc-kyc-confirm.hwc-kyc-confirm-invalid{display:block!important;padding:10px!important;border:1px solid #ef4444!important;border-radius:10px!important;background:#3b1115!important;box-shadow:0 0 0 2px #ef444433!important}.hwc-kyc-confirm-error{display:block!important;color:#ff6868!important;font-size:11px!important;font-weight:900!important;margin-top:7px!important;text-align:right!important;direction:ltr!important}.hwc-kyc-confirm-invalid:after{content:"← د تایید نښه حتمي ده";display:block;color:#ff7777;font-size:10px;font-weight:900;margin-top:6px}.hwc-kyc-confirm-invalid input[type=checkbox]{accent-color:#ef4444!important;outline:2px solid #ef4444!important;outline-offset:2px;border-radius:4px}.hwc-kyc-photo.hwc-kyc-photo-invalid{border-color:#ef4444!important;box-shadow:0 0 0 2px #ef444433!important}.hwc-kyc-photo-invalid:after{content:"دا عکس اړین دی";display:block;color:#ff6868;font-size:11px;font-weight:900;margin-top:8px;text-align:right}';
  style.textContent += 'html[lang="en"] .hwc-kyc-confirm-invalid:after{content:"Confirmation is required"}html[lang="en"] .hwc-kyc-photo-invalid:after{content:"This photo is required"}html[lang="fa"] .hwc-kyc-confirm-invalid:after{content:"تأیید این گزینه الزامی است"}html[lang="fa"] .hwc-kyc-photo-invalid:after{content:"این عکس ضروری است"}html[lang="ar"] .hwc-kyc-confirm-invalid:after{content:"يجب تأكيد الإقرار"}html[lang="ar"] .hwc-kyc-photo-invalid:after{content:"هذه الصورة مطلوبة"}';
  document.head.appendChild(style);

  function closeKyc(goHome) {
    overlay.hidden = true; overlay.removeAttribute('data-hwc-back-route'); overlay.innerHTML = ''; document.body.style.overflow = '';
    if (goHome !== false) {
      document.querySelectorAll('#dashboard .dash-subpage').forEach(el=>el.classList.remove('active'));
      const home=document.getElementById('dashboardMain'); if(home)home.classList.add('active');
      const card=document.getElementById('memberCard'); if(card)card.hidden=false;
      document.querySelectorAll('.dash-nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.tab==='dashboard'));
      window.scrollTo(0,0);
    }
  }
  function panel(content) {
    overlay.hidden=false; document.body.style.overflow='hidden';
    const dir=kycDir();
    overlay.innerHTML='<div class="kyc-panel hwc-kyc-premium-panel" role="dialog" aria-modal="true" aria-label="'+kycT('kyc')+'" dir="'+dir+'"><div class="hwc-kyc-topline"><b>HEWAD COIN · KYC</b><button class="hwc-kyc-home" type="button" data-kyc-home>'+kycT('home')+'</button></div>'+content+'</div>';
    overlay.querySelectorAll('[dir]').forEach(node=>node.dir=dir);
    const walker=document.createTreeWalker(overlay,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const node=walker.currentNode,raw=node.nodeValue.trim(),key=KYC_PASHTO_KEYS[raw];
      if(key)node.nodeValue=node.nodeValue.replace(raw,kycT(key));
      else if(raw.startsWith('عکس چمتو دی: '))node.nodeValue=node.nodeValue.replace('عکس چمتو دی: ',kycT('photoReady'));
      else if(raw.startsWith('ستاسو پخوانۍ غوښتنه رد شوې ده. د رد دلیل: '))node.nodeValue=node.nodeValue.replace('ستاسو پخوانۍ غوښتنه رد شوې ده. د رد دلیل: ',kycT('reason')).replace('. تاسو کولای شئ معلومات اصلاح او بیا یې ولېږئ.',kycT('correct'));
      else if(raw.includes('تذکرې')&&raw.includes('تصدیق'))node.nodeValue=node.nodeValue.replace('د تذکرې تصدیق',kycT('verifyId')).replace('د پاسپورټ تصدیق',kycT('verifyPassport'));
    }
    overlay.querySelectorAll('[alt],[aria-label],[title]').forEach(node=>{
      for(const attr of ['alt','aria-label','title']){
        const value=node.getAttribute(attr),key=value&&KYC_PASHTO_KEYS[value];
        if(key)node.setAttribute(attr,kycT(key));
      }
    });
    overlay.setAttribute('data-hwc-back-route', overlay.querySelector('#hwcKycStepForm') ? 'step-' + state.step : 'overview');
  }
  function renderStatus(s, reason) {
    const approved=s==='approved', pending=s==='pending';
    const celebration=pending?'<div class="hwc-kyc-celebration"><span class="hwc-kyc-party">🎉🥳✨</span><strong>مبارک مو شه!</strong><p>ستاسو د KYC غوښتنه په بریالیتوب ثبت او د HEWAD COIN تخنیکي ټیم ته ولېږل شوه.</p><p>تخنیکي ټیم به ستاسو اسناد د راتلونکو ۲۴ ساعتونو په موده کې وارزوي. د تایید یا رد پایله به درته ښکاره شي.</p></div>':'';
    panel(celebration+'<div class="hwc-kyc-status"><strong>'+(approved?'✓ هویت مو تأیید شوی':pending?'⏳ د هویت غوښتنه تر ارزونې لاندې ده':'د KYC بیا غوښتنه')+'</strong><p>'+(approved?'ستاسو حساب تصدیق شوی او د کارت اسانتیاوې فعالې دي.':pending?'ستاسو غوښتنه تر ارزونې لاندې ده.':'ستاسو پخوانۍ غوښتنه رد شوې ده. د رد دلیل: '+esc(reason||kycT('support'))+'. تاسو کولای شئ معلومات اصلاح او بیا یې ولېږئ.')+'</p></div>'+(approved||pending?'':'<button type="button" class="hwc-kyc-yellow" style="width:100%;margin-top:12px;padding:13px;border:0;border-radius:10px;font-weight:900" data-kyc-restart>بیا غوښتنه وکړئ</button>'));
  }
  async function openKyc() {
    if (!hwcCurrentUser) { if(typeof showNotice==='function')showNotice(kycT('login')); return; }
    panel('<div class="hwc-kyc-body" dir="rtl" role="status"><h4>'+kycT('checking')+'</h4><p class="hwc-kyc-help">'+kycT('wait')+'</p><div aria-hidden="true" style="height:5px;border-radius:8px;background:#303744;overflow:hidden"><span style="display:block;width:38%;height:100%;background:#d8b75c;border-radius:8px"></span></div></div>');
    try {
      const result=await hwcSupabase.from('kyc_applications').select('status,rejection_reason').eq('user_id',hwcCurrentUser.id).order('created_at',{ascending:false}).limit(1).maybeSingle();
      if(result.error)throw result.error;
      const latest=result.data;
      let current=latest&&latest.status;
      if(!current){const profileStatus=await hwcSupabase.from('profiles').select('kyc_status').eq('id',hwcCurrentUser.id).maybeSingle();if(profileStatus.error)throw profileStatus.error;current=profileStatus.data&&profileStatus.data.kyc_status||window.HEWAD_KYC_STATUS||'not_verified';}
      window.HEWAD_KYC_STATUS=current;window.dispatchEvent(new Event('hwc-kyc-status-change'));
      if(current==='approved'||current==='pending'){renderStatus(current,latest&&latest.rejection_reason);return;}
      if(current==='rejected'){renderStatus('rejected',latest&&latest.rejection_reason);return;}
      state.type='';state.step=1;state.values={};clearKycFiles();state.editing=false;renderChoice();
    } catch(error) { console.error('HEWAD KYC status could not be loaded:',error); panel('<div class="hwc-kyc-body" dir="rtl"><h4>'+kycT('unavailable')+'</h4><p class="hwc-kyc-help">'+kycT('noResponse')+'</p><button type="button" class="hwc-kyc-yellow" data-kyc-retry style="width:100%;padding:13px;border:0;border-radius:10px;font-weight:900">'+kycT('retry')+'</button><button type="button" class="hwc-kyc-back" data-kyc-home style="width:100%;margin-top:8px;padding:12px;border-radius:10px">'+kycT('home')+'</button></div>'); }
  }
  function renderChoice() {
    panel('<div class="hwc-kyc-body" dir="rtl"><h4>د هویت سند انتخاب کړئ</h4><p class="hwc-kyc-help">د کارت اضافه کولو لپاره د خپل سند ډول وټاکئ.</p><button type="button" class="hwc-kyc-choice" data-kyc-doc="tazkira"><span class="hwc-kyc-choice-icon">▣</span><span class="hwc-kyc-choice-copy"><b>برېښنايي تذکره</b><small>د تذکرې له لارې د هویت تصدیق</small></span><span class="hwc-kyc-choice-count">۴ مرحلې ›</span></button><button type="button" class="hwc-kyc-choice" data-kyc-doc="passport"><span class="hwc-kyc-choice-icon">▤</span><span class="hwc-kyc-choice-copy"><b>پاسپورټ</b><small>د پاسپورټ له لارې د هویت تصدیق</small></span><span class="hwc-kyc-choice-count">۴ مرحلې ›</span></button><p class="hwc-kyc-help">ستاسو شخصي معلومات او اسناد په خوندي ډول ساتل کېږي.</p></div>');
  }
  function greenCard() {
    let dots=''; for(let i=1;i<=4;i++){dots+='<span class="'+(i===state.step?'active':i<state.step?'complete':'')+'">'+(i<state.step?'✓':i)+'</span>';if(i<4)dots+='<i></i>';}
    return '<div class="hwc-kyc-green-card" dir="rtl"><h3>'+kycT(state.type==='tazkira'?'tazkiraTitle':'passportTitle')+'</h3><p>'+kycT('identitySteps')+'</p><div class="hwc-kyc-steps">'+dots+'</div></div>';
  }
  function stepHelp(){
    const titles=['شخصي معلومات','د استوګنې معلومات','د اسنادو عکسونه','وروستۍ بیاکتنه'];
    const hints=['خپل نوم، تخلص، د سند شمېره او د زېږېدو نېټه د خپل سند مطابق ولیکئ.','خپل هېواد او ولایت په دقت وټاکئ؛ معلومات باید له اوسني استوګنځي سره سمون ولري.','د سند روښانه عکس او یوه تازه سلفي واخلئ یا یې له ګالرۍ پورته کړئ.','خپل ټول معلومات او عکسونه وګورئ. که تېروتنه وي اصلاح یې کړئ، که سم وي غوښتنه وسپارئ.'];
    return '<div class="hwc-kyc-step-help" dir="rtl"><b>'+titles[state.step-1]+'</b><p>'+hints[state.step-1]+'</p></div>';
  }
  function renderStep() {
    const v=state.values; let body='';
    if(state.step===1){
      body='<h4>'+kycT('personal')+'</h4><label>'+kycT(state.type==='tazkira'?'documentNumberTazkira':'documentNumberPassport')+'<input name="document_number" required maxlength="100" value="'+esc(v.document_number)+'"></label><label>نوم<input name="first_name" required maxlength="80" value="'+esc(v.first_name)+'"></label><label>تخلص<input name="last_name" required maxlength="80" value="'+esc(v.last_name)+'"></label><label>د زېږېدو نېټه<input name="date_of_birth" type="date" required value="'+esc(v.date_of_birth)+'"></label>'+(state.type==='passport'?'<label>'+kycT('expiry')+'<input name="passport_expiry_date" type="date" required value="'+esc(v.passport_expiry_date)+'"></label>':'');
    } else if(state.step===2){
      body='<h4>'+kycT('residence')+'</h4><label>'+kycT('country')+'<input name="country" id="hwcKycCountry" type="text" required maxlength="100" autocomplete="off" placeholder="" value="'+esc(v.country)+'"><div id="hwcCountryFlagPreview" style="display:'+(v.country&&countryCodeFor(v.country)?'flex':'none')+';align-items:center;gap:9px;margin-top:7px;padding:8px 10px;border:1px solid #b99743;border-radius:9px"><span style="font-size:24px">'+flagForCountry(v.country)+'</span><b>'+esc(v.country||'')+'</b></div><div class="hwc-country-suggestions" id="hwcCountrySuggestions" hidden></div></label><label>'+kycT('province')+'<input name="province" type="text" required maxlength="100" autocomplete="off" placeholder="" value="'+esc(v.province)+'"></label><label>'+kycT('district')+'<input name="district" type="text" required maxlength="100" autocomplete="off" placeholder="" value="'+esc(v.district)+'"></label>';
    } else if(state.step===3){
      const photo=(name,title,help)=>'<div class="hwc-kyc-photo"><b>'+title+'</b><div class="hwc-kyc-photo-preview">'+(state.previewUrls[name]?'<img src="'+state.previewUrls[name]+'" alt="'+title+'">':'<span>📷 '+help+'</span>')+'</div><small class="'+(state.files[name]?'hwc-uploaded':'')+'">'+(state.files[name]?'عکس چمتو دی: '+esc(state.files[name].name):'تر اوسه عکس نه دی ټاکل شوی')+'</small><div class="hwc-kyc-photo-actions"><button type="button" data-kyc-camera="'+name+'">📷 د کمرې له لارې عکس</button><button type="button" data-kyc-gallery="'+name+'">🖼 له ګالرۍ عکس</button></div><input class="hwc-kyc-file-camera" type="file" name="'+name+'" accept="image/jpeg,image/png,image/webp" capture="'+(name==='selfie'?'user':'environment')+'" hidden><input class="hwc-kyc-file-gallery" type="file" data-file-key="'+name+'" accept="image/jpeg,image/png,image/webp" hidden></div>';
      body='<h4>د اسنادو عکسونه</h4><p class="hwc-kyc-help">یوازې JPG، PNG یا WebP عکسونه؛ هر عکس تر ۱۰ MB پورې.</p><div class="hwc-kyc-photo-grid">'+(state.type==='tazkira'?photo('front','مخکینی عکس','د تذکرې مخ')+photo('back','شاتنی عکس','د تذکرې شا'):photo('passport_page','د معلوماتو لرونکې پاڼې عکس','یوازې هغه پاڼه چې نوم او عکس پکې وي'))+photo('selfie','شخصي سلفي','مخ باید روښانه ښکاره وي')+'</div>';
    } else {
      const rows=[['د سند ډول',state.type==='tazkira'?'برېښنايي تذکره':'پاسپورټ'],[(state.type==='tazkira'?'د تذکرې ID':'د پاسپورټ شمېره'),v.document_number],['نوم',v.first_name],['تخلص',v.last_name],['د زېږېدو نېټه',v.date_of_birth],['هېواد',v.country],['ولایت',v.province],['ولسوالۍ',v.district]];
      if(state.type==='passport')rows.push(['د ختمېدو نېټه',v.passport_expiry_date]);
      const names=state.type==='tazkira'?[['مخکینی عکس',state.files.front],['شاتنی عکس',state.files.back],['سلفي عکس',state.files.selfie]]:[['د معلوماتو لرونکې پاڼې عکس',state.files.passport_page],['سلفي عکس',state.files.selfie]];
      body='<h4>وروستۍ بیاکتنه</h4><div class="hwc-kyc-review">'+rows.map(r=>'<div class="hwc-kyc-review-row"><span>'+esc(r[0])+'</span><b>'+esc(r[1])+'</b></div>').join('')+names.map(r=>'<div class="hwc-kyc-review-photo"><img src="'+(state.previewUrls[(state.type==='tazkira'?({'مخکینی عکس':'front','شاتنی عکس':'back','سلفي عکس':'selfie'}[r[0]]):({'د معلوماتو لرونکې پاڼې عکس':'passport_page','سلفي عکس':'selfie'}[r[0]]))]||'')+'" alt="'+esc(r[0])+'"><b>'+esc(r[0])+' · '+esc(r[1]&&r[1].name)+'</b></div>').join('')+'</div><p class="hwc-kyc-help" style="margin-top:10px">د لېږلو وروسته به اډمین ستاسو غوښتنه وارزوي. تر تأیید مخکې حساب تصدیق شوی نه وي.</p>'+(state.editing?'<div class="hwc-kyc-edit-options"><b>د اصلاح لپاره برخه وټاکئ:</b><button type="button" data-kyc-edit-step="1">✏️ شخصي معلومات اصلاح کړئ</button><button type="button" data-kyc-edit-step="2">✏️ د استوګنې معلومات اصلاح کړئ</button><button type="button" data-kyc-edit-step="3">✏️ د اسنادو عکسونه اصلاح کړئ</button></div>':'')+'<label class="hwc-kyc-confirm"><input type="checkbox" name="kyc_confirm" required>زه تاییدوم چې پورته معلومات او اسناد زما خپل دي او ټول صحیح دي.</label>';
    }
    const back=state.step>1?'<button type="button" class="hwc-kyc-back" data-kyc-back>مخکینۍ صفحه</button>':'';
    const action=state.step<4?'<button type="button" class="hwc-kyc-yellow" data-kyc-next>بلې صفحې ته</button>':'<button type="button" class="hwc-kyc-submit" data-kyc-submit>🟢 د KYC غوښتنه وسپارئ</button><button type="button" class="hwc-kyc-edit" data-kyc-edit>✏️ اصلاح</button>';
    panel(greenCard()+stepHelp()+'<div class="hwc-kyc-body" dir="rtl"><form id="hwcKycStepForm" novalidate>'+body+'<div class="hwc-kyc-actions">'+back+action+'</div></form></div>');
  }
  window.hwcKycBack = function () {
    if (overlay.hidden) return false;
    if (overlay.querySelector('#hwcKycStepForm') && state.step > 1) {
      readStep();
      state.step = Math.max(1, state.step - 1);
      renderStep();
      return true;
    }
    closeKyc(false);
    return true;
  };
  function readStep(){
    const form=overlay.querySelector('form'); if(!form)return;
    const data=new FormData(form);
    ['document_number','first_name','last_name','date_of_birth','passport_expiry_date','country','province','district'].forEach(k=>{if(data.has(k))state.values[k]=String(data.get(k)||'').trim();});
  }
  function clearFieldError(field){
    if(!field)return;
    field.classList.remove('hwc-kyc-invalid');field.removeAttribute('aria-invalid');
    const label=field.closest('label');if(label){label.classList.remove('hwc-kyc-label-invalid');const hint=label.querySelector('.hwc-kyc-error-hint');if(hint)hint.remove();}
  }
  function markFieldError(field,message){
    if(!field)return;
    field.classList.add('hwc-kyc-invalid');field.setAttribute('aria-invalid','true');
    const label=field.closest('label');if(label){label.classList.add('hwc-kyc-label-invalid');let hint=label.querySelector('.hwc-kyc-error-hint');if(!hint){hint=document.createElement('small');hint.className='hwc-kyc-error-hint';label.appendChild(hint);}hint.textContent=message||kycT('required');}
  }
  function markConfirmError(confirm){
    const label=confirm&&confirm.closest('.hwc-kyc-confirm');if(!label)return;
    label.classList.add('hwc-kyc-confirm-invalid');
    confirm.setAttribute('aria-invalid','true');
    let hint=label.querySelector('.hwc-kyc-confirm-error');
    if(!hint){hint=document.createElement('small');hint.className='hwc-kyc-confirm-error';hint.textContent=kycT('confirmError');label.appendChild(hint);}
    label.scrollIntoView({behavior:'smooth',block:'center'});
    confirm.focus({preventScroll:true});
  }
  function clearConfirmError(confirm){
    const label=confirm&&confirm.closest('.hwc-kyc-confirm');if(label){label.classList.remove('hwc-kyc-confirm-invalid');const hint=label.querySelector('.hwc-kyc-error-hint');if(hint)hint.remove();const confirmHint=label.querySelector('.hwc-kyc-confirm-error');if(confirmHint)confirmHint.remove();}
    if(confirm)confirm.removeAttribute('aria-invalid');
  }
  function validateStep(){
    const fields=Array.from(overlay.querySelectorAll('.hwc-kyc-body input:not([type=file]),.hwc-kyc-body select'));
    const invalid=[];
    for(const field of fields){
      const empty=field.required&&!String(field.value||'').trim();
      if(empty||!field.checkValidity()){markFieldError(field,kycT('requiredValid'));invalid.push(field);}
      else clearFieldError(field);
    }
    if(invalid.length){
      const first=invalid[0];first.scrollIntoView({behavior:'smooth',block:'center'});first.focus({preventScroll:true});
      if(typeof showNotice==='function')showNotice(kycT('redFields'));
      return false;
    }
    if(state.step===1&&state.type==='passport'&&state.values.passport_expiry_date<=new Date().toISOString().slice(0,10)){if(typeof showNotice==='function')showNotice(kycT('expiryFuture'));return false;}
    return true;
  }
  function validateFiles(){
    const keys=state.type==='tazkira'?['front','back','selfie']:['passport_page','selfie'];
    let firstMissing=null;
    for(const key of keys){
      const trigger=overlay.querySelector('[data-kyc-camera="'+key+'"]');
      const photo=trigger&&trigger.closest('.hwc-kyc-photo');
      const file=state.files[key];
      if(!file){if(photo)photo.classList.add('hwc-kyc-photo-invalid');if(!firstMissing)firstMissing=photo;continue;}
      if(photo)photo.classList.remove('hwc-kyc-photo-invalid');
      if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>10*1024*1024){if(typeof showNotice==='function')showNotice(kycT('imageFormat'));return false;}
    }
    if(firstMissing){firstMissing.scrollIntoView({behavior:'smooth',block:'center'});if(typeof showNotice==='function')showNotice(kycT('allPhotos'));return false;}
    return true;
  }
  async function submitKyc(){
    if(state.submitting)return;state.submitting=true;
    const button=overlay.querySelector('[data-kyc-submit]');if(button){button.disabled=true;button.textContent=kycT('submitting');}
    const uploaded=[];
    let saved=false;
    try{
      const profileResult=await hwcSupabase.from('profiles').select('mobile_number').eq('id',hwcCurrentUser.id).maybeSingle();
      if(profileResult.error)throw profileResult.error;
      const keys=state.type==='tazkira'?['front','back','selfie']:['passport_page','selfie'];
      const kinds=state.type==='tazkira'?['front','back','selfie']:['passport','selfie'];
      const paths={};
      for(let i=0;i<keys.length;i++){
        const file=state.files[keys[i]],safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(-70);
        const path=hwcCurrentUser.id+'/'+Date.now()+'_'+kinds[i]+'_'+safe;
        const result=await hwcSupabase.storage.from('kyc-documents').upload(path,file,{upsert:false,contentType:file.type});
        if(result.error)throw result.error;uploaded.push(path);paths[keys[i]]=path;
      }
      const insert=await hwcSupabase.from('kyc_applications').insert({
        user_id:hwcCurrentUser.id,first_name:state.values.first_name,last_name:state.values.last_name,
        country:state.values.country,province:state.values.province,district:state.values.district,
        mobile_number:profileResult.data&&profileResult.data.mobile_number||null,
        document_type:state.type==='tazkira'?'National ID / Tazkira':'Passport',
        national_id_number:state.values.document_number,date_of_birth:state.values.date_of_birth,
        passport_expiry_date:state.type==='passport'?state.values.passport_expiry_date:null,
        front_document_path:state.type==='tazkira'?paths.front:paths.passport_page,
        back_document_path:state.type==='tazkira'?paths.back:null,selfie_document_path:paths.selfie
      }).select('id,status,created_at').single();
      if(insert.error)throw insert.error;
      if(!insert.data||insert.data.status!=='pending')throw new Error('KYC request was not saved as pending. Please try again.');
      saved=true;
      // Do not publish country/name to the member card before admin approval.
      // The database review trigger copies the verified identity details only on approval.
      window.HEWAD_KYC_STATUS='pending';window.dispatchEvent(new Event('hwc-kyc-status-change'));
      try{if(typeof loadHwcProfile==='function')await loadHwcProfile(hwcCurrentUser);}catch(refreshError){console.warn('KYC saved; profile refresh will retry later:',refreshError);}
      renderStatus('pending','');
    }catch(error){
      if(!saved){for(const path of uploaded){try{await hwcSupabase.storage.from('kyc-documents').remove([path]);}catch(_){}}}
      const duplicate=error&&(error.code==='23505'||/kyc_one_active_document|already linked to another account/i.test(error.message||''));
      const message=duplicate?kycT('duplicate'):kycT('genericError');
      console.error('HEWAD KYC submission failed:',error);
      if(typeof showNotice==='function')showNotice(kycT('submitError')+message);
      const form=overlay.querySelector('#hwcKycStepForm');
      if(form){let alertBox=form.querySelector('[data-kyc-submit-error]');if(!alertBox){alertBox=document.createElement('p');alertBox.dataset.kycSubmitError='1';alertBox.style.cssText='color:#ff8d8d;font-size:11px;line-height:1.6;padding:10px;border:1px solid #a94442;border-radius:9px';form.insertBefore(alertBox,form.querySelector('.hwc-kyc-actions'));}alertBox.textContent=kycT('submitError')+message;}
      if(button){button.disabled=false;button.textContent=kycT('submit');}
    }finally{state.submitting=false;}
  }
  overlay.addEventListener('click',function(event){
    const retry=event.target.closest('[data-kyc-retry]');if(retry){openKyc();return;}
    const home=event.target.closest('[data-kyc-home]');if(home){closeKyc(true);return;}
    const restart=event.target.closest('[data-kyc-restart]');if(restart){state.type='';state.step=1;state.values={};clearKycFiles();state.editing=false;renderChoice();return;}
    const choice=event.target.closest('[data-kyc-doc]');if(choice){state.type=choice.dataset.kycDoc;state.step=1;state.values={};clearKycFiles();state.editing=false;renderStep();return;}
    const next=event.target.closest('[data-kyc-next]');if(next){readStep();if(!validateStep())return;if(state.step===3&&!validateFiles())return;state.step=Math.min(4,state.step+1);renderStep();return;}
    const back=event.target.closest('[data-kyc-back]');if(back){readStep();state.step=Math.max(1,state.step-1);renderStep();return;}
    const edit=event.target.closest('[data-kyc-edit]');if(edit){state.editing=!state.editing;renderStep();return;}
    const editStep=event.target.closest('[data-kyc-edit-step]');if(editStep){state.step=Number(editStep.dataset.kycEditStep);state.editing=false;renderStep();return;}
    const camera=event.target.closest('[data-kyc-camera]');if(camera){const input=camera.closest('.hwc-kyc-photo').querySelector('.hwc-kyc-file-camera');if(input)input.click();return;}
    const gallery=event.target.closest('[data-kyc-gallery]');if(gallery){const input=gallery.closest('.hwc-kyc-photo').querySelector('.hwc-kyc-file-gallery');if(input)input.click();return;}
    const submit=event.target.closest('[data-kyc-submit]');if(submit){const confirm=overlay.querySelector('[name="kyc_confirm"]');if(!confirm||!confirm.checked){if(typeof showNotice==='function')showNotice(kycT('confirmError'));return;}submitKyc();return;}
  });
  overlay.addEventListener('input',function(event){
    const input=event.target;
    if(input&&input.required&&String(input.value||'').trim()&&input.checkValidity())clearFieldError(input);
    if(!input||input.name!=='country')return;
    const box=overlay.querySelector('#hwcCountrySuggestions');if(!box)return;
    const q=input.value.trim().toLowerCase();
    const matches=q?countries.filter(name=>name.toLowerCase().includes(q)).slice(0,8):[];
    box.innerHTML=matches.map(name=>'<button type="button" data-country-suggest="'+esc(name)+'"><span class="hwc-country-flag">'+flagForCountry(name)+'</span><span>'+esc(name)+'</span></button>').join('');
    box.hidden=!matches.length;
    const preview=overlay.querySelector('#hwcCountryFlagPreview'),match=countryCodeFor(input.value);
    if(preview){preview.style.display=match?'flex':'none';if(match)preview.innerHTML='<span style="font-size:24px">'+flagForCountry(input.value)+'</span><b>'+esc(input.value)+'</b>';}

  });
  overlay.addEventListener('click',function(event){
    const suggestion=event.target.closest('[data-country-suggest]');if(!suggestion)return;
    const input=overlay.querySelector('[name="country"]');if(!input)return;
    input.value=suggestion.dataset.countrySuggest;state.values.country=input.value;
    const preview=overlay.querySelector('#hwcCountryFlagPreview');if(preview){preview.style.display='flex';preview.innerHTML='<span style="font-size:24px">'+flagForCountry(input.value)+'</span><b>'+esc(input.value)+'</b>';}
    const box=overlay.querySelector('#hwcCountrySuggestions');if(box){box.hidden=true;box.innerHTML='';}
  });
  overlay.addEventListener('change',function(event){
    const input=event.target;
    if(input&&input.type==='file'&&input.files&&input.files[0]){const key=input.name||input.dataset.fileKey;const file=input.files[0];if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>10*1024*1024){input.value='';if(typeof showNotice==='function')showNotice(kycT('imageFormat'));return;}if(state.previewUrls[key])URL.revokeObjectURL(state.previewUrls[key]);state.files[key]=file;state.previewUrls[key]=URL.createObjectURL(file);renderStep();}
    if(input&&input.name==='country'){state.values.country=input.value;state.values.province='';renderStep();}
  });
  overlay.addEventListener('change',function(event){
    if(event.target&&event.target.name==='kyc_confirm'&&event.target.checked)clearConfirmError(event.target);
  });
  // Capture the final action before legacy/nested handlers can swallow the click.
  document.addEventListener('click',function(event){
    const submit=event.target&&event.target.closest&&event.target.closest('#kycScreen [data-kyc-submit]');
    if(!submit)return;
    event.preventDefault();event.stopPropagation();
    if(event.stopImmediatePropagation)event.stopImmediatePropagation();
    if(state.submitting)return;
    const confirm=overlay.querySelector('[name="kyc_confirm"]');
    if(!confirm||!confirm.checked){if(confirm)markConfirmError(confirm);return;}
    clearConfirmError(confirm);
    readStep();
    if(!validateFiles())return;
    submitKyc();
  },true);

  window.addEventListener('hwc:language-change',function(){if(overlay.hidden)return;if(overlay.querySelector('#hwcKycStepForm')||state.type)renderStep();else openKyc();});

  window.renderHwcKycFlow=openKyc;
  window.openHwcKyc=openKyc;

  // Replace the legacy demo KYC click handlers with the production four-step flow.
  document.addEventListener('click',function(event){
    const trigger=event.target.closest&&event.target.closest('#addCardBtn,#kycProfileRow');
    if(!trigger)return;
    event.preventDefault();event.stopPropagation();
    if(event.stopImmediatePropagation)event.stopImmediatePropagation();
    openKyc();
  },true);

  const lockedActions=['Deposit','Withdraw','Gift','Gift Code'];
  const locked=action=>!isApproved()&&lockedActions.includes(action);
  const originalOpen=window.openHwcModule;
  if(typeof originalOpen==='function')window.openHwcModule=async function(action){if(locked(action))return openKyc();return originalOpen.apply(this,arguments);};

  document.addEventListener('click',function(event){
    const target=event.target;
    const action=target.closest&&target.closest('[data-action]');
    const walletAction=target.closest&&target.closest('#walletUsdtDeposit,#walletUsdtWithdraw');
    if((walletAction||(action&&locked(action.dataset.action)))&&!isApproved()){
      const requestedAction=action&&String(action.dataset.action||'');
      if(requestedAction){
        try{window.sessionStorage.setItem('hwc_pending_kyc_action',JSON.stringify({action:requestedAction,createdAt:Date.now()}));}
        catch(storageError){console.warn('Could not retain the requested KYC destination:',storageError);}
      }else if(walletAction){
        const walletMap={walletUsdtDeposit:'Deposit',walletUsdtWithdraw:'Withdraw'};
        const walletName=walletMap[walletAction.id];
        if(walletName){try{window.sessionStorage.setItem('hwc_pending_kyc_action',JSON.stringify({action:walletName,createdAt:Date.now()}));}catch(storageError){}}
      }
      event.preventDefault();event.stopPropagation();if(event.stopImmediatePropagation)event.stopImmediatePropagation();openKyc();
    }
  },true);

  function countryFlagForName(name){
    const codes='AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HU IS IN ID IR IQ IE IL JM JP JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV MT MH MR MU MX FM MD MC MN MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA GB US UY UZ VU VA VE VN YE ZM ZW'.split(' ');
    const names=new Intl.DisplayNames(['en'],{type:'region'});
    const code=codes.find(code=>{try{return names.of(code).toLowerCase()===String(name||'').trim().toLowerCase();}catch(e){return false;}});
    return code?String.fromCodePoint(...[...code].map(ch=>127397+ch.charCodeAt(0))):'🌐';
  }
  function refreshCard(){
    const country=document.getElementById('memberCountry'),dial=document.getElementById('memberDialCode');
    const statusEl=document.getElementById('cardKycStatus'),number=document.getElementById('memberCardNumber'),copy=document.getElementById('copyCardNumber');
    if(dial&&country){const selected=country.textContent.trim();const flag=countryFlagForName(selected);const code=dialCodes[selected]||'';dial.textContent=code?flag+' '+code:flag;dial.setAttribute('aria-label',selected+' country flag and calling code');}
    if(!number||!statusEl)return;
    if(number.textContent.trim()!=='KYC REQUIRED'&&number.textContent.trim()!=='—')number.dataset.memberNumber=number.textContent.trim();
    const approved=window.HEWAD_KYC_STATUS==='approved'||statusEl.textContent.trim()==='ACTIVE';
    if(approved){if(number.dataset.memberNumber&&number.textContent!==number.dataset.memberNumber)number.textContent=number.dataset.memberNumber;if(copy)copy.hidden=false;}
    else{if(number.textContent!=='KYC REQUIRED')number.textContent='KYC REQUIRED';if(copy)copy.hidden=true;}
  }
  const cardObserver=new MutationObserver(refreshCard);
  ['memberCountry','memberCardNumber','cardKycStatus'].forEach(id=>{const el=document.getElementById(id);if(el)cardObserver.observe(el,{childList:true,characterData:true,subtree:true});});
  refreshCard();
  const profileStatus=document.getElementById('profileKycStatus');
  if(profileStatus){const obs=new MutationObserver(()=>{if(profileStatus.textContent.trim()==='Not Verified')profileStatus.textContent='Unverified';});obs.observe(profileStatus,{childList:true,characterData:true,subtree:true});if(profileStatus.textContent.trim()==='Not Verified')profileStatus.textContent='Unverified';}
})();