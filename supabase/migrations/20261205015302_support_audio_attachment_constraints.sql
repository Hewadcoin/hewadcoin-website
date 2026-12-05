-- HEWAD COIN Support: allow validated voice notes as well as images.
-- Images remain limited to 5 MB; audio notes are limited to 15 MB.
alter table public.support_messages
  drop constraint if exists support_messages_attachment_mime_check,
  drop constraint if exists support_messages_attachment_size_check;

alter table public.support_messages
  add constraint support_messages_attachment_mime_check
    check (
      attachment_mime_type is null
      or attachment_mime_type in (
        'image/jpeg','image/png','image/webp',
        'audio/webm','audio/ogg','audio/mp4','audio/mpeg',
        'audio/wav','audio/x-wav','audio/aac'
      )
    ),
  add constraint support_messages_attachment_size_check
    check (
      attachment_size_bytes is null
      or (
        attachment_size_bytes > 0
        and attachment_size_bytes <= case
          when attachment_mime_type like 'audio/%' then 15728640
          else 5242880
        end
      )
    );
