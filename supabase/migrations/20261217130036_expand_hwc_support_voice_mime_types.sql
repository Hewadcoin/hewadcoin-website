update storage.buckets
set allowed_mime_types = array(
  select distinct x
  from unnest(coalesce(allowed_mime_types, array[]::text[]) ||
    array['audio/aac','audio/3gpp','audio/3gpp2','audio/x-m4a','audio/webm','audio/ogg','audio/mpeg','audio/mp4','audio/wav','audio/x-wav','image/jpeg','image/png','image/webp','image/gif']) as x
  order by x
)
where id='hwc-chat';