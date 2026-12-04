import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL") ?? "";
const PUBLISHABLE_KEYS = (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}"); }
  catch { return {}; }
})();
const PUBLIC_KEY = PUBLISHABLE_KEYS["default"] ?? Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info, x-supabase-api-version, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "access-control-allow-methods": "POST, OPTIONS",
  "content-type": "application/json"
};
const out = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: cors });

function supportedImage(bytes: Uint8Array, mime: string): boolean {
  if (mime === "image/jpeg") return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === "image/png") return bytes.length > 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  if (mime === "image/webp") {
    const riff = String.fromCharCode(...bytes.slice(0, 4));
    const webp = String.fromCharCode(...bytes.slice(8, 12));
    return bytes.length > 16 && riff === "RIFF" && webp === "WEBP";
  }
  return false;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return out({ error: "Method not allowed." }, 405);
  if (!URL || !PUBLIC_KEY || !SERVICE_KEY) return out({ error: "Secure upload is not configured." }, 503);
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return out({ error: "Sign in before uploading an image." }, 401);

  try {
    const userDb = createClient(URL, PUBLIC_KEY, {
      global: { headers: { Authorization: "Bearer " + token } },
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data: { user }, error: authError } = await userDb.auth.getUser(token);
    if (authError || !user) return out({ error: "Your session is invalid. Please sign in again." }, 401);

    const form = await req.formData();
    const ticketId = String(form.get("ticket_id") ?? "").trim();
    const file = form.get("file");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(ticketId))
      return out({ error: "Invalid support conversation." }, 400);
    if (!(file instanceof File)) return out({ error: "Choose an image file." }, 400);
    if (file.size < 1 || file.size > 5 * 1024 * 1024) return out({ error: "Images must be 5 MB or smaller." }, 400);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
      return out({ error: "Only JPG, PNG and WEBP images are allowed. Video uploads are blocked." }, 415);

    const { data: ticket, error: ticketError } = await userDb
      .from("support_tickets").select("id,user_id,status").eq("id", ticketId).maybeSingle();
    if (ticketError || !ticket) return out({ error: "Support conversation not found or access denied." }, 404);
    if (ticket.user_id === user.id && ticket.status === "closed")
      return out({ error: "This conversation is closed. Ask human support to reopen it before attaching an image." }, 403);

    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!supportedImage(bytes, file.type))
      return out({ error: "The file contents do not match a supported image format." }, 415);

    const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
    const path = user.id + "/" + ticketId + "/" + crypto.randomUUID() + "." + extension;
    const serviceDb = createClient(URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error: uploadError } = await serviceDb.storage.from("support-attachments").upload(path, bytes, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false
    });
    if (uploadError) {
      console.error("Support image upload failed:", uploadError.message);
      return out({ error: "The image could not be stored securely. Please try again." }, 500);
    }
    return out({ path, mime_type: file.type, name: file.name.slice(0, 180), size: file.size });
  } catch (error) {
    console.error("Support upload error:", String(error));
    return out({ error: "Could not process this image. Please try again." }, 500);
  }
});
