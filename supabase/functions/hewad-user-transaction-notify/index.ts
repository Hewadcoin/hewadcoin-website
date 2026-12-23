import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") ?? "";
const API = TOKEN ? "https://api.telegram.org/bot" + TOKEN : "";

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const esc = (value: unknown) => String(value ?? "—").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]!));

const fmt = (value: unknown) => {
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  return Number.isFinite(n) ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 8 }).format(n) : esc(value);
};

const asset = (value: unknown) => {
  const v = String(value ?? "—").toUpperCase();
  return v === "USD" ? "USDT" : v === "HDC" ? "HEWAD COIN (HDC)" : v;
};

const date = (value: unknown, language: string) => {
  if (!value) return "—";
  const d = new Date(String(value));
  if (!Number.isFinite(d.getTime())) return esc(value);
  const locale = language === "fa" ? "fa-AF" : language === "ar" ? "ar" : language === "en" ? "en-GB" : "ps-AF";
  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kabul"
    }).format(d);
  } catch {
    return d.toISOString();
  }
};

const words: Record<string, Record<string, string>> = {
  ps: {
    depositPending: "⏳ ډیپازېټ په انتظار کې",
    depositCompleted: "✅ ډیپازېټ بشپړ شو",
    depositRejected: "❌ ډیپازېټ رد شو",
    withdrawalRequested: "📤 د ویډرا غوښتنه ثبت شوه",
    withdrawalCompleted: "✅ ویډرا بشپړ شو",
    withdrawalRejected: "❌ د ویډرا غوښتنه رد شوه",
    withdrawalMethod: "د ویډرا طریقه", binanceAccountName: "د Binance اکاونټ نوم", binanceId: "Binance ID",
    transferSent: "📤 کوین ولېږل شو",
    transferReceived: "📥 کوین ترلاسه شو",
    convertCompleted: "💱 د کوین تبدیل بشپړ شو",
    amount: "مقدار", coin: "کوین", network: "شبکه", txid: "TXID",
    previous: "پخوانی بیلانس", next: "نوی بیلانس", status: "حالت",
    date: "نېټه او وخت", reason: "د رد دلیل", address: "والټ ادرس",
    fee: "فیس", sender: "لېږونکی", receiver: "ترلاسه کوونکی",
    emailCode: "ایمیل / ریفرل کوډ", fromCoin: "له کوین", sent: "لېږل شوی مقدار",
    toCoin: "تر کوین", received: "ترلاسه شوی مقدار", rate: "د تبدیل نرخ",
    pending: "په انتظار کې", completed: "بشپړ", rejected: "رد شوی"
  },
  fa: {
    depositPending: "⏳ واریز در انتظار است",
    depositCompleted: "✅ واریز تکمیل شد",
    depositRejected: "❌ واریز رد شد",
    withdrawalRequested: "📤 درخواست برداشت ثبت شد",
    withdrawalCompleted: "✅ برداشت تکمیل شد",
    withdrawalRejected: "❌ درخواست برداشت رد شد",
    withdrawalMethod: "روش برداشت", binanceAccountName: "نام حساب Binance", binanceId: "شناسه Binance",
    transferSent: "📤 کوین ارسال شد",
    transferReceived: "📥 کوین دریافت شد",
    convertCompleted: "💱 تبدیل کوین تکمیل شد",
    amount: "مقدار", coin: "کوین", network: "شبکه", txid: "TXID",
    previous: "موجودی قبلی", next: "موجودی جدید", status: "وضعیت",
    date: "تاریخ و زمان", reason: "دلیل رد", address: "آدرس والت",
    fee: "فیس", sender: "فرستنده", receiver: "دریافت‌کننده",
    emailCode: "ایمیل / کد دعوت", fromCoin: "از کوین", sent: "مقدار ارسال‌شده",
    toCoin: "به کوین", received: "مقدار دریافت‌شده", rate: "نرخ تبدیل",
    pending: "در انتظار", completed: "تکمیل شد", rejected: "رد شد"
  },
  en: {
    depositPending: "⏳ Deposit Pending",
    depositCompleted: "✅ Deposit Completed",
    depositRejected: "❌ Deposit Rejected",
    withdrawalRequested: "📤 Withdrawal Request Submitted",
    withdrawalCompleted: "✅ Withdrawal Completed",
    withdrawalRejected: "❌ Withdrawal Rejected",
    withdrawalMethod: "Withdrawal Method", binanceAccountName: "Binance Account Name", binanceId: "Binance ID",
    transferSent: "📤 Transfer Sent",
    transferReceived: "📥 Transfer Received",
    convertCompleted: "💱 Conversion Completed",
    amount: "Amount", coin: "Coin", network: "Network", txid: "TXID",
    previous: "Previous Balance", next: "New Balance", status: "Status",
    date: "Date & Time", reason: "Rejection Reason", address: "Wallet Address",
    fee: "Fee", sender: "Sender", receiver: "Receiver",
    emailCode: "Email / Referral Code", fromCoin: "From Coin", sent: "Sent Amount",
    toCoin: "To Coin", received: "Received Amount", rate: "Exchange Rate",
    pending: "Pending", completed: "Completed", rejected: "Rejected"
  },
  ar: {
    depositPending: "⏳ الإيداع قيد الانتظار",
    depositCompleted: "✅ اكتمل الإيداع",
    depositRejected: "❌ تم رفض الإيداع",
    withdrawalRequested: "📤 تم تسجيل طلب السحب",
    withdrawalCompleted: "✅ اكتمل السحب",
    withdrawalRejected: "❌ تم رفض طلب السحب",
    withdrawalMethod: "طريقة السحب", binanceAccountName: "اسم حساب Binance", binanceId: "معرّف Binance",
    transferSent: "📤 تم إرسال التحويل",
    transferReceived: "📥 تم استلام التحويل",
    convertCompleted: "💱 اكتمل تحويل العملة",
    amount: "المبلغ", coin: "العملة", network: "الشبكة", txid: "TXID",
    previous: "الرصيد السابق", next: "الرصيد الجديد", status: "الحالة",
    date: "التاريخ والوقت", reason: "سبب الرفض", address: "عنوان المحفظة",
    fee: "الرسوم", sender: "المرسل", receiver: "المستلم",
    emailCode: "البريد الإلكتروني / رمز الإحالة", fromCoin: "من العملة", sent: "المبلغ المرسل",
    toCoin: "إلى العملة", received: "المبلغ المستلم", rate: "سعر التحويل",
    pending: "قيد الانتظار", completed: "مكتمل", rejected: "مرفوض"
  }
};


const extendedWords: Record<string, Record<string, string>> = {
  en: {
    stakingApproved:"📈 Staking Approved!", created:"Your staking position has been successfully created.",
    positionNumber:"Position Number", stakedAmount:"Staked Amount", previousBalance:"Previous Balance", newBalance:"New Balance",
    startDate:"Start Date", endDate:"End Date", positionStatus:"Position Status", active:"Active",
    profitDistribution:"💰 Profit Distribution", lossDistribution:"📉 Loss Distribution",
    resultType:"Result Type", profit:"Profit", loss:"Loss", profitPercentage:"Profit Percentage",
    lossPercentage:"Loss Percentage", profitReceived:"Profit Received", lossAmount:"Loss Amount",
    stakedCoins:"Staked Coins", elapsedDays:"Elapsed Days", remainingDays:"Remaining Days",
    completed:"Completed", stakingCompleted:"🏁 Staking Completed!", completionDate:"Completion Date",
    originalStaked:"Original Staked Amount", totalProfit:"Total Profit", totalLoss:"Total Loss", totalReceived:"Total Received",
    referralKyc:"👥 New Referral Member — KYC Approved", referralKycIntro:"A new member invited by you has successfully completed KYC verification.",
    accountName:"Account Name", currentBalance:"Current Balance", totalStaked:"Total Staked", kycStatus:"KYC Status",
    approvalDate:"Approval Date", accountStatus:"Account Status", verified:"Approved",
    referralCommission:"💰 Referral Commission Received!", referralCommissionIntro:"You have received a referral commission.",
    referralMember:"Referral Member", referralLevel:"Referral Level", commissionPercentage:"Commission Percentage",
    commissionReceived:"Commission Received", creditedWallet:"Credited Wallet", walletBalance:"New Wallet Balance",
    passwordChanged:"🔐 Password Changed", passwordIntro:"Your account password has been successfully changed.",
    emailChanged:"📧 Email Address Changed", emailIntro:"Your account email address has been successfully changed.",
    previousEmail:"Previous Email Address", newEmail:"New Email Address", securityWarning:"If you did not make this change, please contact support immediately.",
    announcement:"📢 Important System Announcement", announcementIntro:"A new update has been published on HEWAD COIN.",
    announcementTitle:"Announcement", description:"Description", visitWebsite:"Please visit HEWAD COIN to learn more.",
    date:"Date", time:"Time", coin:"Coin", status:"Status", credited:"Credited", giftRedeemed:"🎁 تم استرداد الهدية بنجاح",giftRedeemedIntro:"تم تفعيل رمز الهدية وإضافة المكافأة إلى محفظة HDC الخاصة بك.",giftAmount:"مقدار الهدية", giftRedeemed:"🎁 هدیه با موفقیت دریافت شد",giftRedeemedIntro:"کد هدیه شما فعال شد و پاداش به کیف پول HDC افزوده شد.",giftAmount:"مقدار هدیه", giftRedeemed:"🎁 ډالۍ په بریالیتوب ترلاسه شوه",giftRedeemedIntro:"ستاسې Gift Code فعال شو او ډالۍ مو HDC والټ ته اضافه شوه.",giftAmount:"د ډالۍ مقدار", giftRedeemed:"🎁 Gift Successfully Redeemed",giftRedeemedIntro:"Your gift code was redeemed and the reward was added to your HDC wallet.",giftAmount:"Gift Amount"
  },
  ps: {
    stakingApproved:"📈 سټیکینګ تأیید شو!", created:"ستاسې نوی سټیکینګ پوزیشن په بریالیتوب جوړ شو.",
    positionNumber:"د پوزیشن شمېره", stakedAmount:"سټیک شوی مقدار", previousBalance:"مخکینی بیلانس", newBalance:"نوی بیلانس",
    startDate:"د پیل نېټه", endDate:"د پای نېټه", positionStatus:"د پوزیشن حالت", active:"فعال",
    profitDistribution:"💰 د ګټې وېش", lossDistribution:"📉 د تاوان وېش",
    resultType:"د پایلې ډول", profit:"ګټه", loss:"تاوان", profitPercentage:"د ګټې فیصدي",
    lossPercentage:"د تاوان فیصدي", profitReceived:"ترلاسه شوې ګټه", lossAmount:"د تاوان مقدار",
    stakedCoins:"سټیک شوي کوینونه", elapsedDays:"تېرې شوې ورځې", remainingDays:"پاتې ورځې",
    completed:"بشپړ", stakingCompleted:"🏁 سټیکینګ بشپړ شو!", completionDate:"د بشپړېدو نېټه",
    originalStaked:"اصلي سټیک شوی مقدار", totalProfit:"ټوله ګټه", totalLoss:"ټول تاوان", totalReceived:"ټول ترلاسه شوي مقدار",
    referralKyc:"👥 نوی ریفرل غړی — KYC تأیید شو", referralKycIntro:"ستاسې د بلنې له لارې یو نوي غړي KYC په بریالیتوب تأیید شو.",
    accountName:"د حساب نوم", currentBalance:"اوسنی بیلانس", totalStaked:"ټول سټیک شوی مقدار", kycStatus:"د KYC حالت",
    approvalDate:"د تأیید نېټه", accountStatus:"د حساب حالت", verified:"تأیید شوی",
    referralCommission:"💰 د ریفرل کمېشن ترلاسه شو!", referralCommissionIntro:"تاسې د ریفرل کمېشن ترلاسه کړ.",
    referralMember:"ریفرل غړی", referralLevel:"ریفرل لیول", commissionPercentage:"د کمېشن فیصدي",
    commissionReceived:"ترلاسه شوی کمېشن", creditedWallet:"هغه والټ چې کمېشن پکې جمع شو", walletBalance:"د والټ نوی بیلانس",
    passwordChanged:"🔐 پاسورډ بدل شو", passwordIntro:"ستاسې د حساب پاسورډ په بریالیتوب بدل شو.",
    emailChanged:"📧 ایمیل ادرس بدل شو", emailIntro:"ستاسې د حساب ایمیل ادرس په بریالیتوب بدل شو.",
    previousEmail:"پخوانی ایمیل ادرس", newEmail:"نوی ایمیل ادرس", securityWarning:"که دا بدلون تاسې نه وي کړی، سمدستي له ملاتړ سره اړیکه ونیسئ.",
    announcement:"📢 د سیستم مهم اعلان", announcementIntro:"په HEWAD COIN کې نوی اپډېټ خپور شوی دی.",
    announcementTitle:"اعلان", description:"توضیحات", visitWebsite:"د نورو معلوماتو لپاره HEWAD COIN وېب‌سایټ وګورئ.",
    date:"نېټه", time:"وخت", coin:"کوین", status:"حالت", credited:"والټ ته جمع شو"
  },
  fa: {
    stakingApproved:"📈 استیکینگ تأیید شد!", created:"موقعیت استیکینگ شما با موفقیت ایجاد شد.",
    positionNumber:"شماره موقعیت", stakedAmount:"مقدار استیک‌شده", previousBalance:"موجودی قبلی", newBalance:"موجودی جدید",
    startDate:"تاریخ شروع", endDate:"تاریخ پایان", positionStatus:"وضعیت موقعیت", active:"فعال",
    profitDistribution:"💰 توزیع سود", lossDistribution:"📉 توزیع زیان",
    resultType:"نوع نتیجه", profit:"سود", loss:"زیان", profitPercentage:"درصد سود",
    lossPercentage:"درصد زیان", profitReceived:"سود دریافت‌شده", lossAmount:"مقدار زیان",
    stakedCoins:"کوین‌های استیک‌شده", elapsedDays:"روزهای سپری‌شده", remainingDays:"روزهای باقی‌مانده",
    completed:"تکمیل‌شده", stakingCompleted:"🏁 استیکینگ تکمیل شد!", completionDate:"تاریخ تکمیل",
    originalStaked:"مقدار اصلی استیک‌شده", totalProfit:"مجموع سود", totalLoss:"مجموع زیان", totalReceived:"مجموع دریافتی",
    referralKyc:"👥 عضو جدید معرفی‌شده — KYC تأیید شد", referralKycIntro:"عضو جدیدی که توسط شما دعوت شده بود، تأیید KYC را با موفقیت تکمیل کرد.",
    accountName:"نام حساب", currentBalance:"موجودی فعلی", totalStaked:"مجموع استیک‌شده", kycStatus:"وضعیت KYC",
    approvalDate:"تاریخ تأیید", accountStatus:"وضعیت حساب", verified:"تأییدشده",
    referralCommission:"💰 کمیسیون معرفی دریافت شد!", referralCommissionIntro:"شما کمیسیون معرفی دریافت کرده‌اید.",
    referralMember:"عضو معرفی‌شده", referralLevel:"سطح معرفی", commissionPercentage:"درصد کمیسیون",
    commissionReceived:"کمیسیون دریافت‌شده", creditedWallet:"کیف پول واریزشده", walletBalance:"موجودی جدید کیف پول",
    passwordChanged:"🔐 رمز عبور تغییر کرد", passwordIntro:"رمز عبور حساب شما با موفقیت تغییر کرد.",
    emailChanged:"📧 نشانی ایمیل تغییر کرد", emailIntro:"نشانی ایمیل حساب شما با موفقیت تغییر کرد.",
    previousEmail:"نشانی ایمیل قبلی", newEmail:"نشانی ایمیل جدید", securityWarning:"اگر این تغییر را شما انجام نداده‌اید، فوراً با پشتیبانی تماس بگیرید.",
    announcement:"📢 اطلاعیه مهم سیستم", announcementIntro:"به‌روزرسانی جدیدی در HEWAD COIN منتشر شده است.",
    announcementTitle:"اطلاعیه", description:"توضیحات", visitWebsite:"برای اطلاعات بیشتر به وب‌سایت HEWAD COIN مراجعه کنید.",
    date:"تاریخ", time:"زمان", coin:"کوین", status:"وضعیت", credited:"واریز شد"
  },
  ar: {
    stakingApproved:"📈 تمت الموافقة على التخزين!", created:"تم إنشاء مركز التخزين الخاص بك بنجاح.",
    positionNumber:"رقم المركز", stakedAmount:"المبلغ المودع", previousBalance:"الرصيد السابق", newBalance:"الرصيد الجديد",
    startDate:"تاريخ البدء", endDate:"تاريخ الانتهاء", positionStatus:"حالة المركز", active:"نشط",
    profitDistribution:"💰 توزيع الأرباح", lossDistribution:"📉 توزيع الخسائر",
    resultType:"نوع النتيجة", profit:"ربح", loss:"خسارة", profitPercentage:"نسبة الربح",
    lossPercentage:"نسبة الخسارة", profitReceived:"الربح المستلم", lossAmount:"مقدار الخسارة",
    stakedCoins:"العملات المودعة", elapsedDays:"الأيام المنقضية", remainingDays:"الأيام المتبقية",
    completed:"مكتمل", stakingCompleted:"🏁 اكتمل التخزين!", completionDate:"تاريخ الإكمال",
    originalStaked:"المبلغ الأصلي المودع", totalProfit:"إجمالي الربح", totalLoss:"إجمالي الخسارة", totalReceived:"إجمالي المستلم",
    referralKyc:"👥 عضو إحالة جديد — تمت الموافقة على KYC", referralKycIntro:"أكمل عضو جديد تمت دعوته من قبلك التحقق من KYC بنجاح.",
    accountName:"اسم الحساب", currentBalance:"الرصيد الحالي", totalStaked:"إجمالي المودع", kycStatus:"حالة KYC",
    approvalDate:"تاريخ الموافقة", accountStatus:"حالة الحساب", verified:"تمت الموافقة",
    referralCommission:"💰 تم استلام عمولة الإحالة!", referralCommissionIntro:"لقد استلمت عمولة إحالة.",
    referralMember:"عضو الإحالة", referralLevel:"مستوى الإحالة", commissionPercentage:"نسبة العمولة",
    commissionReceived:"العمولة المستلمة", creditedWallet:"المحفظة المضافة", walletBalance:"رصيد المحفظة الجديد",
    passwordChanged:"🔐 تم تغيير كلمة المرور", passwordIntro:"تم تغيير كلمة مرور حسابك بنجاح.",
    emailChanged:"📧 تم تغيير عنوان البريد الإلكتروني", emailIntro:"تم تغيير عنوان البريد الإلكتروني لحسابك بنجاح.",
    previousEmail:"عنوان البريد السابق", newEmail:"عنوان البريد الجديد", securityWarning:"إذا لم تقم بهذا التغيير، يرجى الاتصال بالدعم فوراً.",
    announcement:"📢 إعلان نظام مهم", announcementIntro:"تم نشر تحديث جديد على HEWAD COIN.",
    announcementTitle:"الإعلان", description:"الوصف", visitWebsite:"يرجى زيارة موقع HEWAD COIN لمعرفة المزيد.",
    date:"التاريخ", time:"الوقت", coin:"العملة", status:"الحالة", credited:"تمت الإضافة"
  }
};

function maskEmail(value: unknown) {
  const email = String(value ?? "");
  const at = email.indexOf("@");
  if (at < 1) return "—";
  const local = email.slice(0, at);
  return (local.slice(0, 1) + "***@" + email.slice(at + 1));
}

function maskPhone(value: unknown) {
  const raw = String(value ?? "").trim();
  if (!raw) return "—";
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 4 ? "•••• " + digits.slice(-4) : "••••";
}

function renderExtended(eventType: string, payload: any, language: string) {
  const t = extendedWords[language] ?? extendedWords.ps;
  const rows: string[] = [];
  const add = (label: string, value: unknown) => rows.push(line(label, value));
  let title = "";
  let intro = "";

  switch (eventType) {
    case "gift_redeemed": {
      const giftCopy: Record<string, Record<string, string>> = {
        ps: {title:"🎁 ډالۍ په بریالیتوب ترلاسه شوه!",intro:"مبارک دې شه! ستاسې Gift Code په بریالیتوب استعمال شو او ډالۍ مو حساب ته اضافه شوه.",dear:"ګرانه",amount:"د ډالۍ مقدار",coin:"کوین",previous:"پخوانی بیلانس",next:"نوی بیلانس",date:"د ترلاسه کولو نېټه",time:"د ترلاسه کولو وخت",status:"حالت",completed:"بشپړ"},
        fa: {title:"🎁 هدیه با موفقیت دریافت شد!",intro:"تبریک! کد هدیه شما با موفقیت استفاده شد و پاداش به حساب شما افزوده شد.",dear:"کاربر گرامی",amount:"مقدار هدیه",coin:"کوین",previous:"موجودی قبلی",next:"موجودی جدید",date:"تاریخ دریافت",time:"زمان دریافت",status:"وضعیت",completed:"تکمیل‌شده"},
        en: {title:"🎁 Gift Successfully Redeemed",intro:"Congratulations! Your Gift Code was redeemed successfully and the reward was added to your account.",dear:"Dear",amount:"Gift Amount",coin:"Coin",previous:"Previous Balance",next:"New Balance",date:"Redeemed Date",time:"Redeemed Time",status:"Status",completed:"Completed"},
        ar: {title:"🎁 تم استرداد الهدية بنجاح",intro:"تهانينا! تم استخدام رمز الهدية بنجاح وإضافة المكافأة إلى حسابك.",dear:"عزيزي المستخدم",amount:"مقدار الهدية",coin:"العملة",previous:"الرصيد السابق",next:"الرصيد الجديد",date:"تاريخ الاسترداد",time:"وقت الاسترداد",status:"الحالة",completed:"مكتمل"}
      };
      const g = giftCopy[language] ?? giftCopy.en;
      title = g.title;
      intro = "🎉 " + g.intro + "\n\n👤 " + g.dear + " " + String(payload.account_name ?? "—") + "!";
      const coinName = asset(payload.coin);
      add(g.amount, fmt(payload.amount) + " " + coinName);
      add(g.coin, coinName);
      add(g.previous, fmt(payload.previous_balance) + " " + coinName);
      add(g.next, fmt(payload.new_balance) + " " + coinName);
      const redeemedAt = new Date(String(payload.redeemed_at ?? ""));
      const locale = language === "fa" ? "fa-AF" : language === "ar" ? "ar" : language === "ps" ? "ps-AF" : "en-GB";
      if (Number.isFinite(redeemedAt.getTime())) {
        add(g.date, new Intl.DateTimeFormat(locale, {dateStyle:"medium",timeZone:"Asia/Kabul"}).format(redeemedAt));
        add(g.time, new Intl.DateTimeFormat(locale, {timeStyle:"short",timeZone:"Asia/Kabul"}).format(redeemedAt));
      } else {
        add(g.date, date(payload.redeemed_at, language));
      }
      add(g.status, g.completed);
      break;
    }
    case "staking_approved":
      title = t.stakingApproved; intro = "✅ " + t.created;
      add("🔢 " + t.positionNumber, "#" + fmt(payload.position_number));
      add("💰 " + t.stakedAmount, fmt(payload.staked_amount) + " HDC");
      add("💳 " + t.previousBalance, fmt(payload.previous_balance) + " HDC");
      add("💵 " + t.newBalance, fmt(payload.new_balance) + " HDC");
      add("📅 " + t.startDate, date(payload.started_at, language));
      add("🏁 " + t.endDate, date(payload.matures_at, language));
      add("🟢 " + t.positionStatus, t.active);
      break;
    case "staking_profit_distribution":
      title = t.profitDistribution; intro = "";
      add(t.positionNumber, "#" + fmt(payload.position_number));
      add(t.resultType, t.profit);
      add(t.profitPercentage, fmt(payload.percent) + "%");
      add(t.profitReceived, fmt(payload.amount) + " HDC");
      add(t.stakedCoins, fmt(payload.staked_coins) + " HDC");
      add(t.elapsedDays, fmt(payload.elapsed_days) + " Days");
      add(t.remainingDays, fmt(payload.remaining_days) + " Days");
      break;
    case "staking_loss_distribution":
      title = t.lossDistribution; intro = "";
      add(t.positionNumber, "#" + fmt(payload.position_number));
      add(t.resultType, t.loss);
      add(t.lossPercentage, fmt(payload.percent) + "%");
      add(t.lossAmount, fmt(payload.amount) + " HDC");
      add(t.stakedCoins, fmt(payload.staked_coins) + " HDC");
      add(t.elapsedDays, fmt(payload.elapsed_days) + " Days");
      add(t.remainingDays, fmt(payload.remaining_days) + " Days");
      break;
    case "staking_completed":
      title = t.stakingCompleted; intro = "";
      add(t.positionNumber, "#" + fmt(payload.position_number));
      add(t.originalStaked, fmt(payload.original_staked) + " HDC");
      add(t.totalProfit, fmt(payload.total_profit) + " HDC");
      add(t.totalLoss, fmt(payload.total_loss) + " HDC");
      add(t.totalReceived, payload.total_received == null ? "—" : fmt(payload.total_received) + " HDC");
      add(t.startDate, date(payload.started_at, language));
      add(t.endDate, date(payload.matures_at, language));
      add(t.positionStatus, t.completed);
      add(t.completionDate, date(payload.completed_at, language));
      break;
    case "referral_member_kyc_approved":
      title = t.referralKyc; intro = t.referralKycIntro;
      add(t.accountName, payload.account_name);
      add(t.currentBalance, fmt(payload.current_balance) + " HDC");
      add(t.totalStaked, fmt(payload.total_staked) + " HDC");
      add(t.kycStatus, t.verified);
      add(t.approvalDate, date(payload.approval_date, language));
      add(t.accountStatus, payload.account_status);
      break;
    case "referral_commission_received":
      title = t.referralCommission; intro = t.referralCommissionIntro;
      add(t.referralMember, payload.referral_member);
      add(t.positionNumber, "#" + fmt(payload.position_number));
      add(t.referralLevel, "Level " + fmt(payload.level_no));
      add(t.commissionPercentage, fmt(payload.commission_percent) + "%");
      add(t.stakedAmount, fmt(payload.stake_amount) + " HDC");
      add(t.commissionReceived, fmt(payload.amount) + " HDC");
      add(t.creditedWallet, "HDC Wallet");
      add(t.walletBalance, fmt(payload.new_wallet_balance) + " HDC");
      break;
    case "account_password_changed":
      title = t.passwordChanged; intro = t.passwordIntro;
      add(t.date, date(payload.changed_at, language));
      break;
    case "account_email_changed":
      title = t.emailChanged; intro = t.emailIntro;
      add(t.previousEmail, maskEmail(payload.previous_email));
      add(t.newEmail, maskEmail(payload.new_email));
      add(t.date, date(payload.changed_at, language));
      break;
    case "referral_member_joined": {
      const c = ({
        ps: {title:"👥 نوی ریفرل غړی ثبت شو",intro:"ستاسې د بلنې له لارې یو نوی غړی HEWAD COIN سره یوځای شو.",member:"د غړي نوم",code:"د ریفرل کوډ",date:"د ثبت نېټه"},
        fa: {title:"👥 عضو جدید معرفی‌شده ثبت شد",intro:"یک عضو جدید از طریق دعوت شما به HEWAD COIN پیوست.",member:"نام عضو",code:"کد دعوت",date:"تاریخ ثبت"},
        en: {title:"👥 New Referral Member Joined",intro:"A new member joined HEWAD COIN through your referral.",member:"Member Name",code:"Referral Code",date:"Joined At"},
        ar: {title:"👥 انضم عضو إحالة جديد",intro:"انضم عضو جديد إلى HEWAD COIN من خلال دعوتك.",member:"اسم العضو",code:"رمز الإحالة",date:"تاريخ الانضمام"}
      } as Record<string, any>)[language] ?? {title:"👥 New Referral Member Joined",intro:"A new member joined HEWAD COIN through your referral.",member:"Member Name",code:"Referral Code",date:"Joined At"};
      title = c.title; intro = c.intro;
      add(c.member, payload.member_name);
      add(c.code, payload.referral_code);
      add(c.date, date(payload.joined_at, language));
      break;
    }
    case "hdc_price_changed": {
      const c = ({
        ps: {up:"📈 د HDC بیه لوړه شوه",down:"📉 د HDC بیه راټیټه شوه",intro:"د HEWAD COIN رسمي بیه بدله شوې ده.",previous:"پخوانۍ بیه",current:"نوې بیه",date:"د بدلون نېټه"},
        fa: {up:"📈 قیمت HDC افزایش یافت",down:"📉 قیمت HDC کاهش یافت",intro:"قیمت رسمی HEWAD COIN تغییر کرده است.",previous:"قیمت قبلی",current:"قیمت جدید",date:"تاریخ تغییر"},
        en: {up:"📈 HDC Price Increased",down:"📉 HDC Price Decreased",intro:"The official HEWAD COIN price has changed.",previous:"Previous Price",current:"New Price",date:"Change Date"},
        ar: {up:"📈 ارتفع سعر HDC",down:"📉 انخفض سعر HDC",intro:"تم تغيير السعر الرسمي لعملة HEWAD COIN.",previous:"السعر السابق",current:"السعر الجديد",date:"تاريخ التغيير"}
      } as Record<string, any>)[language] ?? {up:"📈 HDC Price Increased",down:"📉 HDC Price Decreased",intro:"The official HEWAD COIN price has changed.",previous:"Previous Price",current:"New Price",date:"Change Date"};
      const quote = String(payload.quote_asset ?? "USD").toUpperCase();
      const oldRate = Number(payload.old_rate ?? 0);
      const newRate = Number(payload.new_rate ?? 0);
      title = newRate > oldRate ? c.up : c.down;
      intro = c.intro;
      add(c.previous, fmt(oldRate) + " " + quote);
      add(c.current, fmt(newRate) + " " + quote);
      add(c.date, date(payload.changed_at, language));
      break;
    }
    case "account_phone_changed": {
      const c = ({
        ps: {title:"📱 د موبایل شمېره بدله شوه",intro:"ستاسې د حساب د موبایل شمېره بدله شوې ده.",previous:"پخوانۍ شمېره",next:"نوې شمېره"},
        fa: {title:"📱 شماره موبایل تغییر کرد",intro:"شماره موبایل حساب شما تغییر کرده است.",previous:"شماره قبلی",next:"شماره جدید"},
        en: {title:"📱 Phone Number Changed",intro:"Your account phone number has been changed.",previous:"Previous Phone",next:"New Phone"},
        ar: {title:"📱 تم تغيير رقم الهاتف",intro:"تم تغيير رقم الهاتف المرتبط بحسابك.",previous:"الرقم السابق",next:"الرقم الجديد"}
      } as Record<string, any>)[language] ?? {title:"📱 Phone Number Changed",intro:"Your account phone number has been changed.",previous:"Previous Phone",next:"New Phone"};
      title = c.title; intro = c.intro;
      add(c.previous, maskPhone(payload.previous_phone));
      add(c.next, maskPhone(payload.new_phone));
      add(t.date, date(payload.changed_at, language));
      break;
    }
    case "system_announcement": {
      const announcementTitle = String(payload.title ?? "");
      const priceMatch = announcementTitle.match(/^📈 HDC\/(USD|AFN) Price Increased$/i)
        || announcementTitle.match(/^📉 HDC\/(USD|AFN) Price Decreased$/i);
      if (priceMatch) {
        const isUp = announcementTitle.startsWith("📈");
        const quote = priceMatch[1].toUpperCase();
        const priceCopy = ({
          ps: {up:"📈 د HDC بیه لوړه شوه",down:"📉 د HDC بیه راټیټه شوه",intro:"د HEWAD COIN رسمي بیه بدله شوې ده."},
          fa: {up:"📈 قیمت HDC افزایش یافت",down:"📉 قیمت HDC کاهش یافت",intro:"قیمت رسمی HEWAD COIN تغییر کرده است."},
          en: {up:"📈 HDC Price Increased",down:"📉 HDC Price Decreased",intro:"The official HEWAD COIN price has changed."},
          ar: {up:"📈 ارتفع سعر HDC",down:"📉 انخفض سعر HDC",intro:"تم تغيير السعر الرسمي لعملة HEWAD COIN."}
        } as Record<string, any>)[language] ?? {up:"📈 HDC Price Increased",down:"📉 HDC Price Decreased",intro:"The official HEWAD COIN price has changed."};
        title = isUp ? priceCopy.up : priceCopy.down;
        intro = priceCopy.intro;
        add(t.coin, "HDC");
        add(({ps:"د بیې واحد",fa:"واحد قیمت",en:"Quote Currency",ar:"عملة التسعير"} as Record<string,string>)[language] ?? "Quote Currency", quote);
      } else {
        title = t.announcement; intro = t.announcementIntro;
        add(t.announcementTitle, payload.title);
      }
      add(t.description, payload.body);
      add(t.date, date(payload.created_at, language));
      break;
    }
    default:
      throw new Error("Unsupported notification type.");
  }

  const parts = ["<b>💎 HEWAD COIN</b>", "━━━━━━━━━━━━━━━━━━", "<b>" + esc(title.replace(/(\p{Extended_Pictographic}\uFE0F?)(?:\s+\1)+/gu,"$1")) + "</b>"];
  if (intro) parts.push(esc(intro));
  if (rows.length) parts.push(rows.join("\n\n"));
  if (eventType === "account_password_changed" || eventType === "account_email_changed" || eventType === "account_phone_changed") parts.push(esc(t.securityWarning));
  if (eventType === "system_announcement") parts.push(esc(t.visitWebsite));
  parts.push("━━━━━━━━━━━━━━━━━━");
  return parts.join("\n\n");
}

function line(label: string, value: unknown) {
  const raw = String(label ?? "").trim();
  const emoji = /[\p{Extended_Pictographic}]/u.test(raw) ? "" :
    /amount|مقدار|المبلغ|مبلغ/i.test(raw) ? "💰 " :
    /coin|کوین|العملة/i.test(raw) ? "🪙 " :
    /network|شبکه|الشبكة/i.test(raw) ? "🌐 " :
    /balance|بیلانس|موجودی|الرصيد/i.test(raw) ? "💳 " :
    /date|نېټه|تاریخ|التاريخ/i.test(raw) ? "📅 " :
    /time|وخت|زمان|الوقت/i.test(raw) ? "🕒 " :
    /status|حالت|وضعیت|الحالة/i.test(raw) ? "🟢 " :
    /email|ایمیل|البريد/i.test(raw) ? "📧 " :
    /address|ادرس|آدرس/i.test(raw) ? "📬 " :
    /fee|فیس|رسوم/i.test(raw) ? "💸 " :
    /position|پوزیشن|موقعیت|المركز/i.test(raw) ? "🔢 " :
    /level|لیول|سطح/i.test(raw) ? "🏅 " : "📝 ";
  return emoji + "• <b>" + esc(raw) + ":</b> " + esc(value ?? "—");
}

async function counterpartyDetails(db: any, userId: string) {
  const [profile, auth] = await Promise.all([
    db.from("profiles").select("first_name,last_name,username,referral_code").eq("id", userId).maybeSingle(),
    db.auth.admin.getUserById(userId)
  ]);
  const p = profile.data ?? {};
  const name = [p.first_name, p.last_name].filter(Boolean).join(" ") || p.username || "—";
  return { name, identifier: auth.data?.user?.email || p.referral_code || "—" };
}

function render(eventType: string, payload: any, t: Record<string, string>, language: string, counterparty?: { name: string; identifier: string }) {
  if (!["deposit_pending","deposit_completed","deposit_rejected","withdrawal_requested","withdrawal_completed","withdrawal_rejected","transfer_sent","transfer_received","convert_completed"].includes(eventType)) return renderExtended(eventType, payload, language);
  const rows: string[] = [];
  const add = (label: string, value: unknown) => rows.push(line(label, value));
  let title = "";

  switch (eventType) {
    case "deposit_pending":
      title = t.depositPending;
      add(t.amount, fmt(payload.amount) + " " + asset(payload.coin));
      add(t.coin, asset(payload.coin));
      add(t.network, payload.network);
      add(t.txid, payload.txid);
      add(t.status, t.pending);
      break;
    case "deposit_completed":
      title = t.depositCompleted;
      add(t.amount, fmt(payload.amount) + " " + asset(payload.coin));
      add(t.coin, asset(payload.coin));
      add(t.network, payload.network);
      add(t.txid, payload.txid);
      add(t.previous, fmt(payload.previous_balance) + " " + asset(payload.coin));
      add(t.next, fmt(payload.new_balance) + " " + asset(payload.coin));
      add(t.status, t.completed);
      break;
    case "deposit_rejected":
      title = t.depositRejected;
      add(t.amount, fmt(payload.amount) + " " + asset(payload.coin));
      add(t.coin, asset(payload.coin));
      add(t.network, payload.network);
      if (payload.txid) add(t.txid, payload.txid);
      if (payload.reason) add(t.reason, payload.reason);
      add(t.status, t.rejected);
      break;
    case "withdrawal_requested":
      title = t.withdrawalRequested;
      add(t.amount, fmt(payload.amount) + " " + asset(payload.coin));
      add(t.coin, asset(payload.coin));
      add(t.withdrawalMethod, payload.withdrawal_method === "BINANCE_UID" ? "Binance ID" : payload.withdrawal_method);
      add(t.network, payload.network);
      if (payload.withdrawal_method === "BINANCE_UID") {
        add(t.binanceAccountName, payload.binance_account_name);
        add(t.binanceId, payload.binance_uid ?? payload.destination);
      } else {
        add(t.address, payload.destination);
      }
      add(t.status, t.pending);
      break;
    case "withdrawal_completed":
      title = t.withdrawalCompleted;
      add(t.amount, fmt(payload.amount) + " " + asset(payload.coin));
      add(t.coin, asset(payload.coin));
      add(t.withdrawalMethod, payload.withdrawal_method === "BINANCE_UID" ? "Binance ID" : payload.withdrawal_method);
      add(t.network, payload.network);
      if (payload.withdrawal_method === "BINANCE_UID") {
        add(t.binanceAccountName, payload.binance_account_name);
        add(t.binanceId, payload.binance_uid ?? payload.destination);
      } else {
        add(t.address, payload.destination);
      }
      add(t.fee, fmt(payload.fee) + " " + asset(payload.coin));
      add(t.previous, fmt(payload.previous_balance) + " " + asset(payload.coin));
      add(t.next, fmt(payload.new_balance) + " " + asset(payload.coin));
      add(t.status, t.completed);
      break;
    case "withdrawal_rejected":
      title = t.withdrawalRejected;
      add(t.amount, fmt(payload.amount) + " " + asset(payload.coin));
      add(t.coin, asset(payload.coin));
      add(t.withdrawalMethod, payload.withdrawal_method === "BINANCE_UID" ? "Binance ID" : payload.withdrawal_method);
      add(t.network, payload.network);
      if (payload.withdrawal_method === "BINANCE_UID") {
        add(t.binanceAccountName, payload.binance_account_name);
        add(t.binanceId, payload.binance_uid ?? payload.destination);
      } else {
        add(t.address, payload.destination);
      }
      if (payload.reason) add(t.reason, payload.reason);
      add(t.status, t.rejected);
      break;
    case "transfer_sent":
      title = t.transferSent;
      add(t.receiver, counterparty?.name ?? "—");
      add(t.amount, fmt(payload.amount) + " HDC");
      add(t.coin, "HEWAD COIN (HDC)");
      add(t.emailCode, counterparty?.identifier ?? "—");
      add(t.fee, fmt(payload.fee) + " HDC");
      add(t.previous, fmt(payload.previous_balance) + " HDC");
      add(t.next, fmt(payload.new_balance) + " HDC");
      add(t.status, t.completed);
      break;
    case "transfer_received":
      title = t.transferReceived;
      add(t.sender, counterparty?.name ?? "—");
      add(t.amount, fmt(payload.amount) + " HDC");
      add(t.coin, "HEWAD COIN (HDC)");
      add(t.emailCode, counterparty?.identifier ?? "—");
      add(t.previous, fmt(payload.previous_balance) + " HDC");
      add(t.next, fmt(payload.new_balance) + " HDC");
      add(t.status, t.completed);
      break;
    case "convert_completed":
      title = t.convertCompleted;
      add(t.fromCoin, asset(payload.from_coin));
      add(t.sent, fmt(payload.sent_amount) + " " + asset(payload.from_coin));
      add(t.toCoin, asset(payload.to_coin));
      add(t.received, fmt(payload.received_amount) + " " + asset(payload.to_coin));
      add(t.rate, fmt(payload.exchange_rate));
      add(t.fee, fmt(payload.fee) + " " + asset(payload.from_coin));
      add(t.previous, fmt(payload.previous_from_balance) + " " + asset(payload.from_coin));
      add(t.next, fmt(payload.new_from_balance) + " " + asset(payload.from_coin));
      add(t.previous, fmt(payload.previous_to_balance) + " " + asset(payload.to_coin));
      add(t.next, fmt(payload.new_to_balance) + " " + asset(payload.to_coin));
      add(t.status, t.completed);
      break;
    default:
      throw new Error("Unsupported transaction notification type.");
  }

  if (eventType !== "gift_redeemed") rows.push(line(t.date, date(payload.created_at, language)));
  return "<b>💎 HEWAD COIN</b>\n━━━━━━━━━━━━━━━━━━\n<b>" + esc(title) + "</b>\n\n" + rows.join("\n\n") + "\n\n━━━━━━━━━━━━━━━━━━";
}

function decorateTelegramText(value: string, fallback = "📝 ") {
  const lines = String(value ?? "").replace(/\r\n/g, "\n").split("\n");
  const emojiPattern = /(?:[#*0-9]\uFE0F?\u20E3|\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic}\uFE0F?)*)/gu;
  return lines.map((line) => {
    if (!line.trim() || /^\s*(━━━━━━━━|══════|[-=_]{4,})/.test(line)) return line;
    const s = line.replace(/<[^>]*>/g, "").toLowerCase();
    const matches = [...line.matchAll(emojiPattern)];
    if (matches.length) {
      let clean = line;
      for (let i = matches.length - 1; i >= 1; i--) {
        const m = matches[i];
        const start = m.index! > 0 && /\\s/.test(clean[m.index! - 1]) ? m.index! - 1 : m.index!;
        clean = clean.slice(0, start) + clean.slice(m.index! + m[0].length);
      }
      return clean;
    }
    const icon =
      /amount|مقدار|المبلغ|مبلغ|balance|بیلانس|موجودی|الرصيد/.test(s) ? "💰 " :
      /coin|کوین|عملة/.test(s) ? "🪙 " :
      /network|شبکه|الشبكة/.test(s) ? "🌐 " :
      /address|آدرس|ادرس/.test(s) ? "📬 " :
      /email|ایمیل|البريد/.test(s) ? "📧 " :
      /date|نېټه|تاریخ|التاريخ/.test(s) ? "📅 " :
      /time|وخت|زمان|الوقت/.test(s) ? "🕒 " :
      /status|حالت|وضعیت|الحالة/.test(s) ? "🟢 " :
      /fee|فیس|رسوم/.test(s) ? "💸 " :
      /position|پوزیشن|موقعیت/.test(s) ? "📈 " :
      /transaction|تراکنش|معامله/.test(s) ? "📜 " :
      /support|پشتیبانی|ملاتړ/.test(s) ? "🎧 " :
      /security|امنیت/.test(s) ? "🛡️ " :
      /error|خطا|تېروتنه|failed|rejected|رد/.test(s) ? "⚠️ " :
      /success|completed|approved|بریالیتوب|بشپړ|تأیید|تایید/.test(s) ? "✅ " :
      /help|راهنما|مرسته/.test(s) ? "ℹ️ " : fallback;
    return icon + line;
  }).join("\n");
}
function decorateTelegramMarkup(value: any): any {
  if (Array.isArray(value)) return value.map(decorateTelegramMarkup);
  if (!value || typeof value !== "object") return value;
  const out: any = {};
  for (const [key, item] of Object.entries(value)) {
    out[key] = key === "text" && typeof item === "string"
      ? decorateTelegramText(item, "🔘 ")
      : decorateTelegramMarkup(item);
  }
  return out;
}
async function sendTelegram(chatId: string, text: string) {
  text = decorateTelegramText(text);
  const response = await fetch(API + "/sendMessage", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true
    })
  });
  let body: any = null;
  try { body = await response.json(); } catch { /* response outcome is unknown */ }
  return { response, body };
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return reply({ error: "POST required" }, 405);
  if (!URL || !SERVICE_KEY || !TOKEN) return reply({ error: "Notification service is not configured." }, 503);

  const secret = req.headers.get("x-admin-notify-secret") ?? "";
  if (secret.length < 32) return reply({ error: "Unauthorized." }, 401);

  const db = createClient(URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: valid, error: authError } = await db.rpc("admin_bot_verify_notification_secret", { p_secret: secret });
  if (authError || valid !== true) return reply({ error: "Unauthorized." }, 401);

  try {
    const body = await req.json().catch(() => ({}));
    if (body.mode !== "drain") return reply({ error: "Unsupported request." }, 400);

    const [settingsResult, claimedResult] = await Promise.all([
      db.from("hewad_bot_control_settings").select("bot_enabled,service_flags").eq("id", true).maybeSingle(),
      db.rpc("hwc_claim_telegram_transaction_notifications", { p_limit: 25 })
    ]);
    if (settingsResult.error) throw settingsResult.error;
    if (claimedResult.error) throw claimedResult.error;

    const settings = settingsResult.data ?? { bot_enabled: true, service_flags: {} };
    const items = claimedResult.data ?? [];
    let sent = 0, skipped = 0, failed = 0, uncertain = 0;

    for (const item of items) {
      try {
        // Deposit Pending is an internal processing state, not a user notification.
        if (item.event_type === "deposit_pending") {
          await db.rpc("hwc_finish_telegram_transaction_notification", {
            p_id: item.id, p_result: "skipped",
            p_error: "Deposit Pending notifications are disabled by product requirement."
          });
          skipped++;
          continue;
        }

        if (!settings.bot_enabled) {
          await db.rpc("hwc_finish_telegram_transaction_notification", {
            p_id: item.id, p_result: "skipped", p_error: "Telegram bot or transaction service is disabled."
          });
          skipped++;
          continue;
        }

        const linkResult = await db.from("telegram_account_links")
          .select("telegram_user_id,language").eq("user_id", item.user_id).maybeSingle();
        if (linkResult.error) throw linkResult.error;

        const link = linkResult.data;
        if (!link?.telegram_user_id) {
          await db.rpc("hwc_finish_telegram_transaction_notification", {
            p_id: item.id, p_result: "skipped", p_error: "Telegram account is not linked."
          });
          skipped++;
          continue;
        }

        const blockedResult = await db.from("hewad_bot_recipients")
          .select("is_blocked").eq("telegram_user_id", link.telegram_user_id).maybeSingle();
        if (blockedResult.error) throw blockedResult.error;
        if (blockedResult.data?.is_blocked === true) {
          await db.rpc("hwc_finish_telegram_transaction_notification", {
            p_id: item.id, p_result: "skipped", p_error: "Telegram delivery is blocked for this recipient."
          });
          skipped++;
          continue;
        }

        const language = ["ps", "fa", "en", "ar"].includes(String(link.language)) ? String(link.language) : "ps";
        const t = words[language];
        let counterparty;
        if (item.event_type === "transfer_sent" || item.event_type === "transfer_received") {
          counterparty = await counterpartyDetails(db, String(item.payload.counterparty_user_id));
        }

        const message = render(item.event_type, item.payload ?? {}, t, language, counterparty);
        const result = await sendTelegram(String(link.telegram_user_id), message);

        if (!result.response.ok || result.body?.ok !== true) {
          if (result.body?.ok === false && Number(result.body?.error_code) === 429) {
            const retryAfter = Number(result.body?.parameters?.retry_after ?? 60);
            await db.rpc("hwc_finish_telegram_transaction_notification", {
              p_id: item.id, p_result: "retry", p_error: result.body?.description ?? "Telegram rate limit.",
              p_retry_after_seconds: retryAfter
            });
          } else if (result.body?.ok === false) {
            await db.rpc("hwc_finish_telegram_transaction_notification", {
              p_id: item.id, p_result: "failed", p_error: result.body?.description ?? "Telegram rejected the message."
            });
          } else {
            await db.rpc("hwc_finish_telegram_transaction_notification", {
              p_id: item.id, p_result: "uncertain", p_error: "Telegram response was incomplete; automatic resend blocked."
            });
            uncertain++;
            continue;
          }
          failed++;
          continue;
        }

        await db.rpc("hwc_finish_telegram_transaction_notification", {
          p_id: item.id, p_result: "sent", p_message_id: result.body.result?.message_id ?? null
        });
        sent++;
      } catch (error) {
        await db.rpc("hwc_finish_telegram_transaction_notification", {
          p_id: item.id, p_result: "uncertain",
          p_error: error instanceof Error ? error.message : "Notification delivery outcome is unknown."
        }).catch(() => null);
        uncertain++;
      }
    }

    return reply({ ok: true, processed: items.length, sent, skipped, failed, uncertain });
  } catch (error) {
    console.error("Telegram transaction notification worker failed:", error);
    return reply({ error: "Notification worker failed." }, 500);
  }
});
