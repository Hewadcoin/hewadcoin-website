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
4. بشپړ Git history bundle (د fetch-depth: 0 له لارې).
5. د Restore لارښودونه.
6. Manifest چې د کابل/UTC وخت، Supabase Project Ref، Git Commit، فایلونه، اندازې او SHA-256 checksums ثبتوي.

دا مواد په یوه منظم ZIP کې بسته کېږي او Restic له لارې Google Drive ته په encrypted بڼه لېږل کېږي. د Restic Repository نوم: `HEWAD-COIN-Backups`.

## د ساتنې پالیسي
- ټول ورځني Snapshotونه د تل لپاره ساتل کېږي.
- د پخوانیو Snapshotونو د حذف لپاره `restic forget` یا `restic prune` نه اجرا کېږي.
- نوی Snapshot یوازې د ZIP او checksum تایید وروسته خوندي ګڼل کېږي.
- که نوی Backup ناکام شي، پخواني Snapshotونه نه حذفېږي.
- د Google Drive د ذخیرې ظرفیت باید وڅارل شي؛ د تل لپاره ساتل د کافي Storage اړتیا لري.

## اړین GitHub Actions Secrets
د Repository Settings → Secrets and variables → Actions لاندې:
- `SUPABASE_DB_URL` یا `SUPABASE_DB_PASSWORD`.
- `SUPABASE_URL`.
- `SUPABASE_SERVICE_ROLE_KEY`.
- `RESTIC_PASSWORD`.
- `RCLONE_CONFIG_B64`.

د دغو Secret ارزښتونه په ZIP کې نه لیکل کېږي. د Database Password، Service Role Key، Restic Password او Google Drive OAuth/Token باید د اډمین له خوا په جلا خوندي Offline Password Manager کې وساتل شي. د Restic Password له لاسه ورکول د بیک‌اپ د لوستلو مخه نیسي.

## د امنیت او Restore مهم محدودیتونه
- د GitHub Actions Secrets ارزښتونه له Workflow څخه بېرته لوستل کېدای نه شي؛ یوازې د Secret نومونه او د بیا تنظیمولو لارښوونې ثبتېدای شي.
- Supabase dashboard-only settings، Auth provider secrets، SMTP، Realtime ځینې تنظیمات، API keys او deployed Edge Function secrets د PostgreSQL dump برخه نه دي او جلا بیا تنظیم ته اړتیا لري.
- د PostgreSQL dump کې د Database schema او data شامل دي، خو د Supabase managed project بشپړ clone نه دی. د Auth او managed schemas Restore باید په جلا ازمایښتي پروژه کې د Supabase-compatible طریقې له مخې وازمویل شي.
- Storage او Database د جلا API عملیاتو له لارې صادرېږي؛ نو د دواړو د capture وختونه په Manifest کې جلا ثبتېږي. د دواړو ترمنځ د بدلونونو د دقیق اټومي همغږۍ ادعا نه کېږي.
- د Restic زېرمتون په Google Drive کې encrypted دی؛ ZIP د Drive په عادي فایلونو کې مستقیم نه ښکاري. د ترلاسه کولو لپاره Restic او هماغه Restic Password ته اړتیا ده.
- دا Workflow Backup جوړوي؛ Production Restore نه اجرا کوي.
- اصلي وېب‌سایټ HTML، فعال Database، یا د کاروونکو معلومات نه بدلوي.

## د بشپړ Restore تایید
تر هغه چې په جلا ازمایښتي Supabase پروژه او جلا وېب‌سایټ چاپېریال کې Database، Storage، GitHub source، Auth او د مهمو فعالیتونو ازموینه بریالۍ نه وي، Backup باید ۱۰۰٪ Restore-tested ونه ګڼل شي.
