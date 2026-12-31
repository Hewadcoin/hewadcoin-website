# د HEWAD COIN اتومات Backup سیستم

## مهالوېش
- هره شپه د افغانستان/کابل په وخت ۰۰:۰۰ بجې Backup اجرا کېږي؛ Cron د UTC په ۱۹:۳۰ دی.
- GitHub Scheduled Actions ښايي د بار له امله څو دقیقې ناوخته پیل شي؛ دقیقې ۰۰:۰۰ تضمین نه لري.
- د عادي GitHub Push له امله Backup نه اجرا کېږي؛ بدلونونه د راتلونکي ټاکلي شپني Backup په Snapshot کې شاملېږي.
- د ازموینې/بیړني حالت لپاره د Actions له لارې لاسي اجرا شونې ده.

## د هرې شپې بشپړ Snapshot
1. د Supabase PostgreSQL بشپړ custom-format dump او د Dump د بشپړېدو وخت.
2. د Supabase Storage ټول Buckets، د Bucket تنظیمات، ټول Objects، د هر فایل اندازه او SHA-256.
3. د GitHub Repository ټول tracked source files د ټاکل شوي Commit مطابق.
4. بشپړ Git history bundle.
5. د Supabase څخه د هماغه وخت ټول deployed Edge Function source code او د Functions لېست.
6. د Restore لارښودونه او د فایلونو SHA-256 Manifest.

دا مواد په یوه منظم ZIP کې بسته کېږي او Restic له لارې Google Drive ته په encrypted بڼه لېږل کېږي. د Restic Repository نوم: `HEWAD-COIN-Backups`.

## اړین GitHub Actions Secrets
د Repository Settings → Secrets and variables → Actions لاندې:
- `SUPABASE_DB_URL` یا `SUPABASE_DB_PASSWORD`.
- `SUPABASE_URL`.
- `SUPABASE_SERVICE_ROLE_KEY`.
- `SUPABASE_ACCESS_TOKEN` — د Supabase CLI له لارې د deployed Edge Functions د لوستلو لپاره.
- `RESTIC_PASSWORD`.
- `RCLONE_CONFIG_B64`.

د Supabase Access Token د Supabase Dashboard → Account → Access Tokens څخه جوړېږي. د امکان تر حده یوازې د اړوند Project د لوستلو اجازه ورکړئ. Token یوازې د GitHub Actions Secret په توګه ثبت کړئ؛ په Chat، Repository یا ZIP کې یې مه لیکئ.

## د ساتنې پالیسي
- ټول ورځني Snapshotونه د تل لپاره ساتل کېږي.
- د پخوانیو Snapshotونو د حذف لپاره `restic forget` یا `restic prune` نه اجرا کېږي.
- نوی Snapshot یوازې د ZIP او checksum تایید وروسته خوندي ګڼل کېږي.
- که نوی Backup ناکام شي، پخواني Snapshotونه نه حذفېږي.
- د Google Drive د ذخیرې ظرفیت باید وڅارل شي؛ د تل لپاره ساتل د کافي Storage اړتیا لري.

## امنیت او Restore محدودیتونه
- د GitHub Actions Secrets ارزښتونه له Workflow څخه بېرته لوستل کېدای نه شي؛ یوازې اړین Secret نومونه او د بیا تنظیمولو لارښوونې ثبتېدای شي.
- د Supabase Auth provider secrets، SMTP credentials، API keys، project dashboard settings او deployed Edge Function secrets د PostgreSQL dump یا د Function source برخه نه دي؛ جلا خوندي Offline Password Manager ته اړتیا لري.
- د PostgreSQL dump د Database schema او data ساتي، خو د Supabase managed project بشپړ clone نه دی. Auth او managed schemas باید په جلا ازمایښتي پروژه کې د Supabase-compatible طریقې له مخې Restore او وازمویل شي.
- د Storage او Database capture وختونه جلا ثبتېږي؛ د دواړو ترمنځ د بدلونونو د دقیق اټومي همغږۍ ادعا نه کېږي.
- د Restic زېرمتون په Google Drive کې encrypted دی؛ ZIP د Drive په عادي فایلونو کې مستقیم نه ښکاري. د ترلاسه کولو لپاره Restic او هماغه Restic Password ته اړتیا ده.
- دا Workflow Backup جوړوي؛ Production Restore نه اجرا کوي.
- اصلي وېب‌سایټ HTML، فعال Database، یا د کاروونکو معلومات نه بدلوي.

## د بشپړ Restore تایید
تر هغه چې په جلا ازمایښتي Supabase پروژه او جلا وېب‌سایټ چاپېریال کې Database، Storage، GitHub source، deployed Edge Functions، Auth او د مهمو فعالیتونو ازموینه بریالۍ نه وي، Backup باید ۱۰۰٪ Restore-tested ونه ګڼل شي.
