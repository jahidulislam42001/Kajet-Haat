/** Photos and voice messages. They are kept in the database, which has room for them while the site is small. */
import { File, newId, type FileDoc } from "./db.ts";
import { t } from "./lang.ts";
import { badInput } from "./trouble.ts";

const DAY = 86_400_000;
const PHOTO = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+=*)$/;
const VOICE = /^data:(audio\/(?:webm|mp4|ogg|mpeg|aac))(?:;[\w.=, -]+)*;base64,([A-Za-z0-9+/]+=*)$/;

export const fileUrl = (id: string | null) => (id ? `/api/files/${id}` : null);
/** Any photo, but only for a signed-in admin. */
export const adminFile = (id: string) => `/api/admin/files/${id}`;

async function keep(ownerId: string, jobId: string | null, type: string, data: Buffer, forAdmins = false) {
  const _id = newId();
  // Nobody needs a photo of a leaking tap two weeks later, so job files delete themselves.
  await File.create({ _id, ownerId, jobId, type, data, ...(jobId ? { expiresAt: new Date(Date.now() + 14 * DAY) } : {}), ...(forAdmins ? { forAdmins } : {}) });
  return _id;
}
export async function keepPhoto(ownerId: string, jobId: string | null, url: string | null, forAdmins = false) {
  if (!url) return null;
  const data = Buffer.from(url.match(PHOTO)?.[1] ?? "", "base64");
  if (data.length > 600_000 || data[0] !== 0xff || data[1] !== 0xd8) throw badInput(t("Could not use that photo. Try another.", "ছবিটা নেওয়া গেল না। অন্য ছবি দিন।"));
  return keep(ownerId, jobId, "image/jpeg", data, forAdmins);
}
export async function keepVoice(ownerId: string, jobId: string | null, url: string | null) {
  if (!url) return null;
  const [, type, body] = url.match(VOICE) ?? [];
  const data = Buffer.from(body ?? "", "base64");
  if (!type || !data.length || data.length > 1_200_000) throw badInput("কথাটা পাঠানো গেল না। আবার বলুন বা লিখে দিন।");
  return keep(ownerId, jobId, type, data);
}

/** Sends the file. Some phones ask for sound in pieces and play nothing otherwise. */
export function sendFile(f: FileDoc, range: string | null) {
  // Read with .lean(), so this is MongoDB's own wrapper around the bytes.
  const raw = f.data as unknown as { buffer: Uint8Array } | Uint8Array;
  const data = new Uint8Array(raw instanceof Uint8Array ? raw : raw.buffer);
  const headers: Record<string, string> = {
    "content-type": f.type, "accept-ranges": "bytes", "x-content-type-options": "nosniff", "content-security-policy": "sandbox; default-src 'none'",
    "cache-control": f.jobId || f.forAdmins ? "private, max-age=3600" : "public, max-age=31536000, immutable",
  };
  const m = range?.match(/^bytes=(\d*)-(\d*)$/);
  if (m && (m[1] || m[2])) {
    const from = m[1] ? Number(m[1]) : Math.max(0, data.length - Number(m[2]));
    const to = m[1] && m[2] ? Math.min(Number(m[2]), data.length - 1) : data.length - 1;
    if (from > to) return new Response(null, { status: 416, headers: { ...headers, "content-range": `bytes */${data.length}` } });
    return new Response(data.slice(from, to + 1), { status: 206, headers: { ...headers, "content-range": `bytes ${from}-${to}/${data.length}` } });
  }
  return new Response(data, { headers });
}
