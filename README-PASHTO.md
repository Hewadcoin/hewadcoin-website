# د HEWAD COIN اتومات Backup سیستم

## مهالوېش
- هره شپه د افغانستان/کابل په وخت ۰۰:۰۰ بجې GitHub Actions د Backup کار پیلوي.
- مهالویش د UTC په ۱۹:۳۰ تنظیم شوی. GitHub کله ناکله د بار له امله د پیل وخت لږ ځنډوي.
- د اړتیا پر مهال د Actions له لارې لاسي اجرا هم شونې ده.

## څه شی Backup کېږي؟
1. د Supabase PostgreSQL ډیټابېس dump.
2. د Supabase Storage د ټولو Bucketونو فایلونه او فولډرونه.
3. د GitHub Repository ټول tracked source files؛ د محلي secrets او private-key فایلونه قصداً نه شاملېږي.
4. د Backup manifest چې د جوړېدو وخت، د Supabase Project Ref، Git commit، د فایلونو شمېر، اندازې او SHA-256 checksum لري.

دا مواد په منظم جوړښت کې په یوه ZIP کې بسته کېږي. ZIP د Restic له لارې Google Drive ته په encrypted بڼه انتقالېږي. په Google Drive کې د Restic ذخیره: `HEWAD-COIN-Backups`.

## اړین GitHub Actions Secrets
د Repository Settings → Secrets and variables → Actions لاندې:
- `SUPABASE_DB_URL`: د PostgreSQL معتبر connection URI؛ password کې ځانګړي توري باید URL-encode شي.
- `SUPABASE_URL`: د Supabase پروژې URL.
- `SUPABASE_SERVICE_ROLE_KEY`: یوازې د GitHub Secret په توګه.
- `RESTIC_PASSWORD`: اوږد او ځانګړی رمز؛ یوه خوندي offline کاپي یې وساتئ.
- `RCLONE_CONFIG_B64`: د Google Drive د `drive` remote rclone config په Base64 بڼه.

هیڅکله password، service-role key، OAuth token یا Restic password په Repository، ZIP کې په plaintext، یا Chat کې مه شریکوئ.

## ساتنه
- وروستي ۱۴ ورځني، ۸ اوونیز او ۱۲ میاشتني restore points ساتل کېږي.
- Restic په Google Drive کې د Backup معلومات encrypt کوي.
- هر Backup ZIP د انتقال مخکې د ZIP integrity، اړینو برخو او manifest له مخې تاییدېږي.
- ناکام یا نیمګړی اجرا د بریالي Backup په توګه نه شمېرل کېږي.

## مهم محدودیتونه
- GitHub Scheduled Actions د دقیقې ۰۰:۰۰ تضمین نه کوي؛ یوازې د پیل غوښتنه په دې وخت تنظیم شوې.
- د Database dump د بریالیتوب تر څنګ باید په جلا ازمایښتي Supabase پروژه کې Restore وازمویل شي.
- Supabase Auth، managed configuration، Edge Function deployed secrets، API keys، SMTP، Realtime، dashboard-only settings او نور managed موارد ممکن جلا انتقال/تنظیم ته اړتیا ولري؛ یو PostgreSQL dump د ټول Supabase کلاوډ پروژې بشپړ clone نه دی.
- دا Workflow یوازې Backup جوړوي؛ production Restore نه اجرا کوي.
- د Storage د ټولو فایلونو شمېر او checksum باید له Supabase سره پرتله او په staging کې وازمویل شي.
- د وېب‌سایټ اصلي HTML او فعال سیستم د Backup Workflow له خوا نه بدلېږي.

## د لومړي Backup شرط
تر هغه چې `SUPABASE_DB_URL` سم نه وي او یو بشپړ Workflow په بریالیتوب پای ته نه وي رسېدلی، Backup فعال او تایید شوی مه ګڼئ. د Workflow وروستۍ نتیجه او د ZIP محتویات باید وکتل شي.
