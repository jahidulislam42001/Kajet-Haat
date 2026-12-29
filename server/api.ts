/** Every request to /api comes here. The answers are JSON, and every problem has a message in Bangla for the screen. */
import { ZodError } from "zod";
import { connect, File, User, type UserDoc } from "./db.ts";
import { sendFile } from "./files.ts";
import { enter, goOut, isKnown, stayIn, whoIs } from "./login.ts";
import { badInput, Trouble } from "./trouble.ts";
import * as work from "./work.ts";

const BIGGEST = 3_500_000; // a voice message and a photo fit; Vercel itself stops at 4.5 MB
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers } });

export async function handle(r: Request): Promise<Response> {
  try { return await answer(r); } catch (e) {
    if (e instanceof Trouble) return json({ error: { code: e.code, message: e.message } }, e.status);
    if (e instanceof ZodError) {
      const said = e.issues.map((i) => i.message).find((m) => /[\u0980-\u09FF]/.test(m));
      return json({ error: { code: "bad_input", message: said ?? badInput().message } }, 400);
    }
    console.error("[api]", r.method, new URL(r.url).pathname, e);
    return json({ error: { code: "server", message: "আমাদের দিকে একটা সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।" } }, 500);
  }
}

/** Stops other websites from acting for a visitor, on top of the SameSite cookie. */
function sameSiteOnly(r: Request) {
  const origin = r.headers.get("origin");
  if (!origin || r.method === "GET") return;
  const host = URL.canParse(origin) ? new URL(origin).host : "";
  if (host !== r.headers.get("host") && host !== r.headers.get("x-forwarded-host")) throw new Trouble(403, "other_site", "অন্য ওয়েবসাইট থেকে এটা করা যাবে না।");
}
async function readBody(r: Request): Promise<any> {
  const text = Number(r.headers.get("content-length") ?? 0) > BIGGEST ? null : await r.text();
  if (text === null || text.length > BIGGEST) throw new Trouble(413, "too_big", "ছবি বা কথা অনেক বড়। ছোট করে আবার দিন।");
  try { const b = JSON.parse(text || "{}"); if (b && typeof b === "object") return b; } catch { /* told below */ }
  throw badInput();
}

async function answer(r: Request): Promise<Response> {
  const url = new URL(r.url);
  const path = url.pathname.replace(/^\/api\/?/, "").replace(/\/$/, "");
  const at = `${r.method} ${path}`;
  sameSiteOnly(r);

  if (at === "GET workers") {
    // Without a database people can still look around.
    const connected = await connect().then(() => true, () => false);
    return json({ workers: await work.listWorkers(url.searchParams.get("trade"), url.searchParams.get("area"), connected) });
  }

  await connect();
  if (at === "GET health") return json({ ok: true });
  const ip = r.headers.get("x-real-ip") ?? r.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (at === "POST login/look") return json({ known: await isKnown((await readBody(r)).phone, ip) });
  if (at === "POST login") {
    const user = await enter(await readBody(r), ip);
    return json({ me: await work.seeMe(user) }, 200, { "set-cookie": await stayIn(r, user._id) });
  }
  if (at === "DELETE login") return json({ me: null }, 200, { "set-cookie": await goOut(r) });

  const user = await whoIs(r);
  const file = path.match(/^files\/([0-9a-f]{24})$/)?.[1];
  if (file && r.method === "GET") {
    const f = await File.findById(file).lean();
    if (!f || !(await work.maySee(f.jobId, user))) throw nothing();
    return sendFile(f, r.headers.get("range"));
  }
  if (at === "GET me") return json({ me: user && (await work.seeMe(user)) });

  if (!user) throw new Trouble(401, "signed_out", "আগে আপনার নম্বর আর পিন দিন।");
  if (at === "DELETE me") { await work.forgetMe(user); return json({ me: null }, 200, { "set-cookie": await goOut(r) }); }
  if (at === "POST jobs") { const id = await work.makeJob(user, await readBody(r)); return json({ id, me: await fresh(user) }); }
  if (at === "PUT worker") { await work.becomeWorker(user, await readBody(r)); return json({ me: await fresh(user) }); }
  if (at === "PATCH worker") { await work.switchWork(user, await readBody(r)); return json({ me: await fresh(user) }); }

  const [, id, what] = path.match(/^jobs\/([0-9a-f]{24})\/(\w+)$/) ?? [];
  if (id && r.method === "POST") {
    const body = await readBody(r);
    switch (what) {
      case "cancel": await work.cancelJob(user, id); break;
      case "finish": await work.finishJob(user, id, body); break;
      case "rate": await work.rateJob(user, id, body); break;
      case "take": await work.takeOffer(user, id); break;
      case "refuse": await work.refuseOffer(user, id); break;
      case "earned": await work.finishWork(user, id, body); break;
      case "giveback": await work.giveBackWork(user, id); break;
      case "seen": await work.sawCallOff(user, id); break;
      default: throw nothing();
    }
    return json({ me: await fresh(user) });
  }
  throw nothing();
}
const nothing = () => new Trouble(404, "nothing", "এখানে কিছু নেই।");
/** The person as they are after the change. */
const fresh = async (u: UserDoc) => work.seeMe((await User.findById(u._id).lean()) ?? u);
