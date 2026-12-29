"use client";
import Link from "next/link";
import { useState } from "react";
import type { AdminPerson, People as Found } from "@/lib/admin-types";
import { BAN_REASONS } from "@/lib/admin-words";
import { useWords } from "@/lib/admin";
import { toEnDigits } from "@/lib/phone";
import { of } from "@/lib/words";
import { Facts, Mark, Sure, Why, type Pick } from "@/components/admin/Bits";
import { face, PersonLine, typed, work } from "@/components/admin/Lines";
import { List, type Change } from "@/components/admin/List";
import { Icon } from "@/components/Icons";

/** A made-up worker. An admin can take them off the site and bring them back. */
function Sample({ p, change, busy }: { p: AdminPerson; change: Change; busy: boolean }) {
  const words = useWords(), { t, num, many } = words;
  const w = p.worker!, hidden = p.sample!.hidden;
  return (
    <>
      <div className="who">{face(p)}<div><h2>{p.name}</h2><p className="with-mark">{work(p, words)} <Mark tone="demo">{t("Sample", "নমুনা")}</Mark></p></div></div>
      {hidden && <p className="tip">{t("Hidden. Nobody can see or book this worker on the site.", "লুকানো আছে। সাইটে কেউ তাকে দেখতে বা ডাকতে পারবেন না।")}</p>}
      <Facts rows={[[t("Area", "এলাকা"), words.area(p.area)], [t("Visit fee", "আসার খরচ"), words.taka(w.fee)], [t("Jobs shown", "যত কাজ দেখানো হয়"), t(`${num(w.jobs)} (${many(w.happy, "happy customer", "happy customers")})`, `${num(w.jobs)}টা, ${num(w.happy)} জন খুশি`)]]} />
      <div className="doings">
        <Link className="btn plain small" href={`/admin/jobs?q=${p.id}`}>{t("See jobs", "কাজগুলো দেখুন")}</Link>
        {hidden ? <button type="button" className="btn main small" disabled={busy} onClick={() => change("show")}>{t("Show on the site", "সাইটে আবার দেখান")}</button>
          : <button type="button" className="btn plain small danger" disabled={busy} onClick={() => change("hide")}>{t("Hide from the site", "সাইট থেকে লুকান")}</button>}
      </div>
      <p className="soft">{t("This is an example, not a real person, so there is no phone number. People see samples only where no real worker is free. If somebody has booked this one, hiding tells them that nobody is coming.", "এটা একটা উদাহরণ, আসল মানুষ নন, তাই ফোন নম্বর নেই। যেখানে আসল মিস্ত্রি খালি নেই, শুধু সেখানে নমুনা দেখা যায়। কেউ তাকে ডেকে থাকলে, লুকালে ক্রেতা জানবেন যে কেউ আসছেন না।")}</p>
    </>
  );
}
function Person({ p, change, busy }: { p: AdminPerson; change: Change; busy: boolean }) {
  const words = useWords(), { t, taka, when } = words;
  const [ask, setAsk] = useState<"ban" | "delete" | null>(null);
  const end = p.phone.slice(-4), w = p.worker;
  if (ask === "ban") return (
    <Why title={t(`Ban ${p.name}?`, `${p.name}কে আটকাবেন?`)} note={t("They will be logged out everywhere and cannot log in again. If they are a worker, nobody will see them. If a job is under way, the other person will be told. You can undo this later. They will see this reason when they try to log in.", "সব ফোন থেকে বের হয়ে যাবেন, আর ঢুকতে পারবেন না। মিস্ত্রি হলে কেউ তাকে দেখবে না। চলতি কাজ থাকলে অন্য পক্ষ জেনে যাবেন। পরে আবার চালু করা যাবে। ঢুকতে চাইলে তিনি এই কারণটা দেখবেন।")}
      reasons={BAN_REASONS.map((r) => t(...r))} button={t("Ban", "আটকে দিন")} busy={busy} onBack={() => setAsk(null)} onSend={(reason) => void change("ban", { reason }).then((ok) => { if (ok) setAsk(null); })} />
  );
  if (ask === "delete") return (
    <Sure title={t(`Delete ${p.name}’s account?`, `${of(p.name)} অ্যাকাউন্ট মুছবেন?`)} note={t("Name, number, address and photo will be deleted for good and cannot be brought back. They can join again if they want to. To keep somebody out, ban them instead.", "নাম, নম্বর, ঠিকানা আর ছবি একেবারে মুছে যাবে, আর ফেরত আসবে না। তিনি চাইলে আবার নাম লেখাতে পারবেন। ঠেকাতে চাইলে মুছবেন না, আটকে দিন।")}
      label={t(`To confirm, type the last 4 digits of the number: ${end}`, `নিশ্চিত হলে নম্বরের শেষ ৪টা সংখ্যা লিখুন: ${words.digits(end)}`)} right={(typed) => toEnDigits(typed.trim()) === end} button={t("Delete for good", "একেবারে মুছুন")} busy={busy} onBack={() => setAsk(null)} onSend={() => void change("delete")} />
  );
  return (
    <>
      <div className="who">{face(p)}<div><h2>{p.name}</h2><p>{work(p, words)}</p></div></div>
      {p.banned && <p className="warn">{t(`Banned since ${when(p.banned.at)}. Reason:`, `${when(p.banned.at)} থেকে আটকানো। কারণ:`)} {words.reason(p.banned.reason)}</p>}
      <Facts rows={[
        [t("Number", "নম্বর"), <span key="n" className="with-mark"><span className="whole">{words.phone(p.phone)}</span> {p.checked ? <Mark tone="good">{t("Checked", "যাচাই করা")}</Mark> : <Mark tone="wait">{t("Not checked", "যাচাই হয়নি")}</Mark>}</span>], [t("Area", "এলাকা"), words.area(p.area)],
        [t("Visit fee", "আসার খরচ"), w && taka(w.fee)], [t("Today", "আজ"), w && (w.on ? t("Working", "কাজে আছেন") : t("Day off", "ছুটিতে"))], [t("Jobs done", "কাজ করেছেন"), w && t(`${words.num(w.jobs)} (${words.many(w.happy, "happy customer", "happy customers")})`, `${words.num(w.jobs)}টা, ${words.num(w.happy)} জন খুশি`)], [t("Earned", "পেয়েছেন"), w && taka(w.earned)],
        [t("Bookings made", "ডেকেছেন"), t(words.num(p.calls), `${words.num(p.calls)} বার`)], [t("Joined", "যোগ দিয়েছেন"), when(p.createdAt)],
      ]} />
      <div className="doings">
        <a className="btn plain small" href={`tel:${p.phone}`}><Icon name="phone" />{t("Call", "ফোন করুন")}</a>
        <Link className="btn plain small" href={`/admin/jobs?q=${typed(p.phone)}`}>{t("See jobs", "কাজগুলো দেখুন")}</Link>
        <button type="button" className="btn plain small" disabled={busy} onClick={() => change(p.checked ? "uncheck" : "check")}>{p.checked ? t("Undo number check", "যাচাই তুলে নিন") : t("I checked the number", "নম্বর যাচাই করেছি")}</button>
        {p.banned ? <button type="button" className="btn main small" disabled={busy} onClick={() => change("unban")}>{t("Unban", "আবার চালু করুন")}</button>
          : <button type="button" className="btn plain small danger" onClick={() => setAsk("ban")}>{t("Ban", "আটকে দিন")}</button>}
        <button type="button" className="btn plain small danger" onClick={() => setAsk("delete")}>{t("Delete", "মুছে ফেলুন")}</button>
      </div>
      {!p.checked && !p.banned && <p className="soft">{t("Call the number and talk to them. If it is the right person, press “I checked the number”. Only admins can see this.", "নম্বরে ফোন করে কথা বলুন। মানুষটা ঠিক হলে “নম্বর যাচাই করেছি” চাপুন। এটা শুধু অ্যাডমিনরা দেখবেন।")}</p>}
    </>
  );
}
export function People() {
  const { t, num, many } = useWords();
  const shows: Pick[] = [
    { id: "", text: t("Everyone", "সবাই") }, { id: "workers", text: t("Workers", "মিস্ত্রি") }, { id: "customers", text: t("Customers", "ক্রেতা") }, { id: "sample", text: t("Sample workers", "নমুনা মিস্ত্রি"), tone: "demo" },
    { id: "unchecked", text: t("Number not checked", "নম্বর যাচাই হয়নি"), tone: "wait" }, { id: "banned", text: t("Banned", "আটকানো"), tone: "bad" },
  ];
  const count = ({ total, samples }: Found) => [
    (total > samples || !samples) && t(many(total - samples, "person", "people"), `${num(total - samples)} জন`), samples > 0 && t(many(samples, "sample", "samples"), `নমুনা ${num(samples)} জন`),
  ].filter(Boolean).join(", ");
  return <List<AdminPerson, Found> name="people" title={t("People", "মানুষ")} count={count} hint={t("Name, number, work or area", "নাম, নম্বর, কাজ বা এলাকা")} shows={shows} heads={[t("Name", "নাম"), t("Number and area", "নম্বর আর এলাকা"), t("Work", "কাজ"), t("Status", "অবস্থা")]} label={(p) => p.name}
    line={(p) => <PersonLine p={p} />} detail={(p, change, busy) => (p.sample ? <Sample p={p} change={change} busy={busy} /> : <Person p={p} change={change} busy={busy} />)} />;
}
