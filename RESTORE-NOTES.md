# د HEWAD COIN لاسي Restore لارښود

## مهم
دا لارښود د بیړني Restore لپاره دی. اوسنی Workflow یوازې Backup جوړوي؛ Production ته په اتومات ډول Restore نه کوي. تر ټولو لومړی باید په جلا ازمایښتي چاپېریال کې د همدې پروسې تمرین وشي. په خراب Production سیستم کې په اټکل یا بې له اوسني حالت Backup څخه هېڅ destructive command مه اجرا کوئ.

## ۱. د Google Drive څخه د ټاکلي Snapshot ترلاسه کول
1. په باوري کمپیوټر کې Restic او rclone نصب کړئ.
2. د GitHub Actions Secret `RCLONE_CONFIG_B64` څخه د Google Drive ریموټ تنظیم کړئ.
3. د `RESTIC_PASSWORD` خوندي Offline کاپي وکاروئ. دا Password د بیک‌اپ د لوستلو لپاره اړین دی.
4. د Restic Repository مسیر وټاکئ: `rclone:drive:HEWAD-COIN-Backups`.
5. `restic snapshots --tag hewadcoin` اجرا کړئ او د نېټې/وخت له مخې سم Snapshot وټاکئ.
6. Snapshot جلا فولډر ته راوباسئ: `restic restore <SNAPSHOT_ID> --target ./recovery`.
7. په راایستل شوي فولډر کې `HEWAD-COIN-FULL-BACKUP-*.zip` ومومئ او جلا فولډر ته یې Extract کړئ.

## ۲. د بیک‌اپ اعتبار
1. د ZIP فایل Integrity ازموینه وکړئ.
2. `manifest.json` وګورئ: Project Ref، Backup time، Git Commit او د فایلونو لېست.
3. د Manifest ټول SHA-256 checksums تایید کړئ.
4. ډاډ ترلاسه کړئ چې Database، Storage، Git history، `project/deployed-edge-functions/` او `restore/` موجود دي.
5. د Backup نېټه او وخت ثبت کړئ؛ د بېلابېلو ورځو Database او Storage نسخې سره مه ګډوئ.

## ۳. د GitHub پروژې بېرته نصب
1. د `project/repository-history.bundle` څخه په جلا Recovery فولډر کې Repository Clone کړئ.
2. د Manifest د `github_commit` سره سم Commit checkout کړئ.
3. د `project/repository/` فایلونه د همدې Commit له source سره پرتله کړئ.
4. تر ازموینې مخکې اصلي GitHub Pages/Production ته Push مه کوئ.
5. د GitHub Actions Secrets او د Deployment تنظیمات د خوندي Offline ریکارډ له مخې بیا تنظیم کړئ.

## ۴. د Edge Functions بېرته نصب
- `project/deployed-edge-functions/` د بیک‌اپ پر وخت د Supabase څخه ترلاسه شوی deployed source لري.
- `project/repository/supabase/functions/` د GitHub Repository د هماغه Commit source ساتي.
- د دواړو ترمنځ توپیرونه د بیا Deploy مخکې پرتله کړئ؛ یوازې تایید شوی source Deploy کړئ.
- Supabase CLI د Function download پر مهال import maps او `deno.json` ځینې وخت نه راښکته کوي؛ د Repository د config او dependencies فایلونه هم وڅېړئ.

## ۵. د Database بېرته نصب
- `database/full.dump` د PostgreSQL custom-format dump دی.
- لومړی یې یوازې په جلا، تشه او ازمایښتي Supabase پروژه کې د مناسب PostgreSQL/Supabase نسخې سره Restore کړئ.
- د `pg_restore` هر ډول `--clean` یا `--if-exists` موجود Objects حذفولای شي؛ په Production کې یې بې له تایید او مخکېني اضطراري Backup څخه مه کاروئ.
- Supabase Auth او managed schemas ځانګړې پاملرنه غواړي؛ عادي `pg_restore` د Supabase ټول Cloud project، Auth providers یا dashboard settings نه راژوندی کوي.
- د Restore وروسته د Tables، RLS، grants، functions، triggers، users او مهمو مالي ریکارډونو شمېر او صحت تایید کړئ.

## ۶. د Storage بېرته نصب
- `storage/_manifest.json` د Buckets تنظیمات، د Objects مسیرونه، Metadata، اندازې او SHA-256 لري.
- ټول فایلونه د هماغه Bucket نوم او Object path لاندې بېرته Upload کړئ.
- د Bucket public/private حالت، file size limit او allowed MIME types له Manifest سره برابر کړئ.
- د هر Upload وروسته د فایل اندازه او SHA-256 تایید کړئ.
- د موجودو فایلونو د overwrite کولو مخکې د هدف Storage اوسنی حالت جلا خوندي کړئ.

## ۷. اړین تنظیمات او Secrets
دا ارزښتونه په Backup ZIP کې قصداً په plaintext نه ساتل کېږي:
- Database password او connection string.
- Supabase Service Role Key او نور API keys.
- Supabase Access Token، Restic password او Google Drive OAuth credentials.
- Auth Provider secrets، SMTP credentials او Edge Function secrets.

دا معلومات باید د اډمین په خوندي Offline Password Manager کې موجود وي. د Supabase dashboard-only settings، Auth redirect URLs/providers، SMTP، Realtime او نور managed تنظیمات جلا بیا تنظیم او تایید غواړي.

## ۸. د وېب‌سایټ د فعالولو مخکې ازموینې
- Login/Signup او Auth.
- د کاروونکو حسابونه او User IDs.
- د هر کارونکي HDC بیلانس.
- Deposit، Withdrawal، Transactions، Staking او Convert.
- Profit/Loss او Referral records.
- KYC، Support chat او د Support فایلونه.
- Admin roles، permissions او RLS.
- Telegram/Edge Functions او نور بهرني اتصالونه.
- د Storage ټول Buckets او Objects.

یوازې هغه وخت د وېب‌سایټ Production نسخه فعاله کړئ چې ټولې ازموینې بریالۍ وي او د ټاکل شوي Snapshot وخت له معلوماتو سره سمون ولري.

## د معلوماتو د ساتنې اصل
هره شپه نوی بشپړ Snapshot جوړېږي. ټول ورځني Snapshotونه د تل لپاره ساتل کېږي؛ د نوي Backup ناکامي باید هېڅکله پخوانی سالم Snapshot حذف نه کړي.
