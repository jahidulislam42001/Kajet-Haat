/**
 * Emails, all of them about admin accounts. They go out through a Gmail address: SMTP_USER and SMTP_PASSWORD.
 * While the site runs on somebody's own computer without these, letters are kept here and shown on the screen instead.
 */
import nodemailer from "nodemailer";
import { langNow, t } from "./lang.ts";
import { limit } from "./login.ts";
import { Trouble } from "./trouble.ts";
import type { Letter } from "../lib/admin-types.ts";
import { WORDS, type Lang, type Words } from "../lib/admin-words.ts";

const HOUR = 3_600_000, DAY = 24 * HOUR;
const A_DAY = 400; // Gmail stops an address at 500 a day

/** Started with "npm run dev" or "npm run preview", with the database on this computer. Never true on Vercel. */
export const onThisComputer = () => process.env.KAJER_HAAT_LOCAL === "1" && !process.env.VERCEL && /^mongodb:\/\/127\.0\.0\.1[:/]/.test(process.env.MONGODB_URI ?? "");

const user = () => process.env.SMTP_USER ?? "";
const password = () => (process.env.SMTP_PASSWORD ?? "").replace(/\s/g, ""); // Google shows app passwords with spaces
/** The owner's address. Its mailbox decides who becomes an admin, so whoever can open it needs nobody else's yes. */
export const owner = () => (process.env.ADMIN_INBOX || user() || "owner@kajer-haat.example").trim().toLowerCase();

/** Where links in emails point. Never taken from the request, which a visitor controls. */
function siteUrl() {
  const e = process.env;
  if (e.SITE_URL) return e.SITE_URL.replace(/\/+$/, "");
  const host = e.VERCEL_ENV === "preview" ? e.VERCEL_BRANCH_URL : e.VERCEL_PROJECT_PRODUCTION_URL;
  return host ? `https://${host}` : e.VERCEL ? "" : `http://localhost:${e.PORT || 3000}`;
}
const realMail = () => Boolean(user() && password() && siteUrl());
export const mailReady = () => realMail() || onThisComputer();
export function needMail() {
  if (!mailReady()) throw new Trouble(501, "no_mail", t("Sending emails is not set up yet.", "ইমেইল পাঠানোর ব্যবস্থা এখনো চালু হয়নি।"));
}

/** Counted before looking anybody up, so the answer never shows who has an account. */
export async function limitMail(email: string, ip: string) {
  const wait = t("A few emails were already sent. Check your spam folder, or try again in an hour.", "কয়েকটা ইমেইল আগেই পাঠানো হয়েছে। স্প্যাম ফোল্ডার দেখুন, অথবা এক ঘণ্টা পরে আবার চেষ্টা করুন।");
  await limit("mail-to", email, 5, HOUR, wait);
  await limit("mail-ip", ip, 60, HOUR, wait);
}

type Text = { subject: string; title: string; lines: string[]; facts?: string[]; links?: { text: string; path: string }[]; end: string };

const shared = globalThis as unknown as { kajerHaatLetters?: Letter[] };
/** The last few letters that were not really sent. */
export const letters = () => (shared.kajerHaatLetters ??= []);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
function html(t: Text, links: { text: string; href: string }[], { lang, brand }: Words) {
  const p = (s: string, more = "") => `<p style="margin:0 0 18px;line-height:1.6;${more}">${s}</p>`;
  return `<!DOCTYPE html><html lang="${lang}"><body style="margin:0;padding:28px 14px;background:#f1f5f4;color:#14282c;font:17px/1.6 'Noto Sans Bengali',Arial,sans-serif">
<div style="max-width:500px;margin:0 auto;background:#fff;border-top:10px solid #1c2b52;padding:28px">
${p(brand, "font-weight:700;color:#1c2b52")}<h1 style="margin:0 0 12px;font-size:25px;line-height:1.35">${esc(t.title)}</h1>
${t.lines.map((l) => p(esc(l))).join("")}${t.facts ? p(t.facts.map(esc).join("<br>"), "background:#f1f5f4;padding:14px 16px") : ""}
${links.map((l, i) => `<a href="${l.href}" style="display:inline-block;margin:0 8px 14px 0;padding:12px 24px;border:1px solid #0b5d4b;border-radius:10px;text-decoration:none;font-weight:700;${i ? "color:#0b5d4b" : "background:#0b5d4b;color:#fff"}">${l.text}</a>`).join("")}
${p(esc(t.end), "color:#52666a;font-size:15px")}</div></body></html>`;
}

async function send(to: string, lang: Lang, write: (w: Words) => Text) {
  const w = WORDS[lang], letter = write(w);
  const links = (letter.links ?? []).map((l) => ({ text: l.text, href: siteUrl() + l.path }));
  if (!realMail()) {
    needMail();
    letters().unshift({ to, subject: letter.subject, lines: [...letter.lines, ...(letter.facts ?? [])], links, at: Date.now() });
    letters().splice(8);
    return;
  }
  await limit("mail-all", "day", A_DAY, DAY, t("No more emails can be sent today. Try again tomorrow.", "আজ আর ইমেইল পাঠানো যাচ্ছে না। কালকে আবার চেষ্টা করুন।"));
  try {
    await nodemailer.createTransport({
      host: "smtp.gmail.com", port: 465, secure: true, auth: { user: user(), pass: password() },
      connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12_000,
    }).sendMail({
      from: { name: w.brand, address: user() }, to: { name: "", address: to }, subject: letter.subject, html: html(letter, links, w),
      text: [letter.title, ...letter.lines, ...(letter.facts ?? []), ...links.map((l) => `${l.text}: ${l.href}`), letter.end].filter(Boolean).join("\n\n"),
    });
  } catch (e) {
    const { code, responseCode } = e as { code?: string; responseCode?: number };
    console.error("[mail]", code ?? "", responseCode ?? "");
    throw new Trouble(502, "mail_failed", t("The email could not be sent. Try again in a few minutes.", "ইমেইলটা পাঠানো গেল না। কয়েক মিনিট পরে আবার চেষ্টা করুন।"));
  }
}

// The letters. What a visitor typed goes only to the site's own inbox, so signing up cannot be used to send spam.
// Each is in the language of the person who reads it: `lang` says which, when that is not the one who is asking.

/** Links carry their secret after the #, which browsers do not send, so it never lands in a server's log. */
export const sendReview = (who: { name: string; email: string }, token: string, own: boolean) => send(owner(), "en", ({ t }) => ({
  subject: own ? t("Is this you? Approve your admin account", "আপনিই তো? নিজের অ্যাডমিন অ্যাকাউন্ট অনুমোদন করুন") : t(`${who.name} wants to be an admin: approve or refuse`, `${who.name} অ্যাডমিন হতে চান: অনুমোদন দিন বা ফিরিয়ে দিন`),
  title: own ? t("Somebody signed up with your own email", "আপনার নিজের ইমেইল দিয়ে সাইন আপ করা হয়েছে") : t("Somebody signed up as an admin", "একজন অ্যাডমিন হিসেবে সাইন আপ করেছেন"),
  lines: [own ? t("If it was you, just now, press Approve. If it was not you, press Refuse.", "এইমাত্র আপনি নিজে করে থাকলে অনুমোদন দিন। আপনি না হলে ফিরিয়ে দিন।")
    : t("Approve only if this person told you that they signed up. The site has not checked that the email is really theirs. Admins can see people’s names, numbers and home addresses, and can ban and delete them.", "ইনি নিজে আপনাকে সাইন আপ করার কথা জানালে তবেই অনুমোদন দিন। ইমেইলটা সত্যিই তার কি না, সাইট তা যাচাই করেনি। অ্যাডমিন মানুষের নাম, নম্বর আর বাসার ঠিকানা দেখতে পান, কাউকে আটকাতে বা মুছতে পারেন।")],
  facts: [`${t("Name", "নাম")}: ${who.name}`, `${t("Email", "ইমেইল")}: ${who.email}`],
  links: [{ text: t("Approve", "অনুমোদন দিন"), path: `/admin/request?do=yes#${token}` }, { text: t("Refuse", "ফিরিয়ে দিন"), path: `/admin/request?do=no#${token}` }],
  end: t("You will be asked once more after you press. Keep this email: the same link can take the admin access away later. Do not forward it.", "চাপ দিলে আরেকবার জিজ্ঞেস করা হবে। ইমেইলটা রেখে দিন, পরে এই লিংক দিয়েই অ্যাডমিন বাদ দিতে পারবেন। কাউকে ফরোয়ার্ড করবেন না।"),
}));
export const sendApproved = (to: string, lang: Lang) => send(to, lang, ({ t, brand }) => ({
  subject: t(`You are approved as a ${brand} admin`, "আপনি এখন কাজের হাটের অ্যাডমিন"), title: t("You are approved as an admin", "আপনি অ্যাডমিন হিসেবে অনুমোদন পেয়েছেন"), lines: [t("Now log in with your email and the password you chose.", "নিজের ইমেইল আর যে পাসওয়ার্ড দিয়েছিলেন, তা দিয়ে এখন লগ ইন করুন।")],
  links: [{ text: t("Log in", "লগ ইন"), path: "/admin?approved=yes" }], end: t("If you did not sign up, reply to this email so that the owner can remove the account.", "আপনি সাইন আপ না করে থাকলে এই ইমেইলের উত্তরে জানান, মালিক অ্যাকাউন্টটা বাদ দেবেন।"),
}));
export const sendRejected = (to: string, lang: Lang) => send(to, lang, ({ t, brand }) => ({
  subject: t(`Your ${brand} admin account`, "কাজের হাটের অ্যাডমিন অ্যাকাউন্ট"), title: t("Not approved", "অনুমোদন হয়নি"), lines: [t("The admin account you signed up for was not approved.", "আপনার অ্যাডমিন অ্যাকাউন্টের অনুমোদন হয়নি।")],
  end: t("You can still use the site as before. If you did not sign up, ignore this email.", "সাইটটা আগের মতোই ব্যবহার করতে পারবেন। আপনি সাইন আপ না করে থাকলে এই ইমেইল ভুলে যান।"),
}));
export const sendPasswordLink = (to: string, token: string) => send(to, langNow(), ({ t, brand }) => ({
  subject: t(`${brand}: set a new password`, "কাজের হাট: নতুন পাসওয়ার্ড দিন"), title: t("Set a new password", "নতুন পাসওয়ার্ড দিন"), lines: [t("Somebody, probably you, asked for a new password for the admin account.", "কেউ একজন, হয়তো আপনিই, অ্যাডমিন অ্যাকাউন্টের নতুন পাসওয়ার্ড চেয়েছেন।")],
  links: [{ text: t("Set a new password", "নতুন পাসওয়ার্ড দিন"), path: `/admin/password#${token}` }], end: t("The link works once, within 1 hour. If you did not ask for it, you do not need to do anything.", "লিংকটা একবারই কাজ করবে, ১ ঘণ্টার মধ্যে। আপনি না চেয়ে থাকলে কিছু করতে হবে না।"),
}));
