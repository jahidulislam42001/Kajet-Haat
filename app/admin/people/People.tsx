"use client";
import Link from "next/link";
import type { AdminPerson, People as Found } from "@/lib/admin-types";
import { BAN_REASONS } from "@/lib/admin-words";
import { useWords } from "@/lib/admin";
import { toEnDigits } from "@/lib/phone";
import { of } from "@/lib/words";
import { Facts, Mark, Sure, Why } from "@/components/admin/Bits";
import { face, PersonMarks, typed, work } from "@/components/admin/Lines";
import { List, RowWords, type Tools } from "@/components/admin/List";
import { Menu } from "@/components/admin/Menu";
import { Sign } from "@/components/admin/Sign";

/** Everything that can be done to a person, the same on the row and on their own sheet. */
function useDoings(p: AdminPerson, { change }: Tools) {
  const { t } = useWords();
  return {
    unban: () => change("unban", t(`${p.name} is unbanned.`, `${p.name} আবার চালু হয়েছেন।`)),
    check: () => (p.checked ? change("uncheck", t("The number check is undone.", "যাচাই তুলে নেওয়া হয়েছে।")) : change("check", t(`The number of ${p.name} is marked as checked.`, `${of(p.name)} নম্বর যাচাই করা হলো।`))),
    show: () => change("show", t(`${p.name} is on the site again.`, `${p.name} আবার সাইটে আছেন।`)), hide: () => change("hide", t(`${p.name} is hidden from the site.`, `${p.name} সাইট থেকে লুকানো হলো।`)),
  };
}
const contactsOf = (p: AdminPerson) => `/admin/contacts?q=${p.sample ? p.id : typed(p.phone)}`, jobsOf = (p: AdminPerson) => `/admin/jobs?q=${p.sample ? p.id : typed(p.phone)}`;

function Row({ p, tools }: { p: AdminPerson; tools: Tools }) {
  const words = useWords(), { t, num, many, when } = words, w = p.worker, does = useDoings(p, tools), { busy, open } = tools;
  return (
    <>
      {face(p)}
      <RowWords name={p.name} marks={<PersonMarks p={p} />} onOpen={() => open()}>
        <p className="row-more">{!p.sample && <span className="whole">{words.phone(p.phone)}</span>}<span>{words.area(p.area)}</span><span>{work(p, words)}</span></p>
        <p className="row-more aside">{p.sample ? <span>{t("Made up, not a real person", "আসল মানুষ নন, উদাহরণ")}</span> : <><span>{t(`Joined ${when(p.createdAt)}`, `যোগ দিয়েছেন ${when(p.createdAt)}`)}</span>{p.calls > 0 && <span>{t(`Booked ${many(p.calls, "time", "times")}`, `${num(p.calls)} বার ডেকেছেন`)}</span>}{w && <span>{t(`${many(w.jobs, "job", "jobs")} done`, `${num(w.jobs)}টা কাজ করেছেন`)}</span>}</>}</p>
        {p.banned && <p className="row-why">{t(`Banned ${when(p.banned.at)}.`, `আটকানো হয়েছে ${when(p.banned.at)}।`)} {words.reason(p.banned.reason)}</p>}
      </RowWords>
      <div className="row-doings">
        {p.sample ? (p.sample.hidden ? <button type="button" className="btn plain small" disabled={busy} onClick={does.show} aria-label={t(`Show ${p.name}`, `${p.name}, আবার দেখান`)}>{t("Show", "দেখান")}</button> : <button type="button" className="btn plain small danger" disabled={busy} onClick={does.hide} aria-label={t(`Hide ${p.name}`, `${p.name}, লুকান`)}>{t("Hide", "লুকান")}</button>)
          : p.banned ? <button type="button" className="btn plain small" disabled={busy} onClick={does.unban} aria-label={t(`Unban ${p.name}`, `${p.name}, আবার চালু করুন`)}>{t("Unban", "চালু করুন")}</button> : <button type="button" className="btn plain small danger" onClick={() => open("ban")} aria-label={t(`Ban ${p.name}`, `${p.name}, আটকে দিন`)}>{t("Ban", "আটকান")}</button>}
        <Menu label={t(`More for ${p.name}`, `${p.name}, আরও`)} items={[
          { text: t("See everything", "সব দেখুন"), icon: "eye", onPick: () => open() }, { text: t("Who they are in touch with", "কার সাথে যোগাযোগ"), icon: "contacts", href: contactsOf(p) }, { text: t("See their jobs", "কাজগুলো দেখুন"), icon: "jobs", href: jobsOf(p) },
          !p.sample && { text: p.checked ? t("Undo number check", "যাচাই তুলে নিন") : t("I checked the number", "নম্বর যাচাই করেছি"), icon: p.checked ? "undo" : "check", onPick: does.check },
          !p.sample && "line", !p.sample && { text: t("Delete account", "অ্যাকাউন্ট মুছুন"), icon: "trash", danger: true, onPick: () => open("delete") },
        ]} />
      </div>
    </>
  );
}

/** A made-up worker. An admin can take them off the site and bring them back. */
function Sample({ p, tools }: { p: AdminPerson; tools: Tools }) {
  const words = useWords(), { t, num, many } = words, does = useDoings(p, tools), { busy } = tools;
  const w = p.worker!, hidden = p.sample!.hidden;
  return (
    <>
      <div className="who">{face(p)}<div><h2>{p.name}</h2><p className="with-mark">{work(p, words)} <Mark tone="demo">{t("Sample", "নমুনা")}</Mark></p></div></div>
      {hidden && <p className="tip">{t("Hidden. Nobody can see or book this worker on the site.", "লুকানো আছে। সাইটে কেউ তাকে দেখতে বা ডাকতে পারবেন না।")}</p>}
      <Facts rows={[[t("Area", "এলাকা"), words.area(p.area)], [t("Visit fee", "আসার খরচ"), words.taka(w.fee)], [t("Jobs shown", "যত কাজ দেখানো হয়"), t(`${num(w.jobs)} (${many(w.happy, "happy customer", "happy customers")})`, `${num(w.jobs)}টা, ${num(w.happy)} জন খুশি`)]]} />
      <div className="doings">
        <Link className="btn plain small" href={jobsOf(p)}>{t("See jobs", "কাজগুলো দেখুন")}</Link><Link className="btn plain small" href={contactsOf(p)}>{t("Contacts", "যোগাযোগ")}</Link>
        {hidden ? <button type="button" className="btn main small" disabled={busy} onClick={does.show}>{t("Show on the site", "সাইটে আবার দেখান")}</button>
          : <button type="button" className="btn plain small danger" disabled={busy} onClick={does.hide}>{t("Hide from the site", "সাইট থেকে লুকান")}</button>}
      </div>
      <p className="soft">{t("This is an example, not a real person, so there is no phone number. People see samples only where no real worker is free. If somebody has booked this one, hiding tells them that nobody is coming.", "এটা একটা উদাহরণ, আসল মানুষ নন, তাই ফোন নম্বর নেই। যেখানে আসল মিস্ত্রি খালি নেই, শুধু সেখানে নমুনা দেখা যায়। কেউ তাকে ডেকে থাকলে, লুকালে ক্রেতা জানবেন যে কেউ আসছেন না।")}</p>
    </>
  );
}
function Person({ p, tools, ask }: { p: AdminPerson; tools: Tools; ask: string }) {
  const words = useWords(), { t, taka, when } = words, does = useDoings(p, tools), { change, busy, open } = tools;
  const end = p.phone.slice(-4), w = p.worker;
  if (ask === "ban") return (
    <Why title={t(`Ban ${p.name}?`, `${p.name}কে আটকাবেন?`)} note={t("They will be logged out everywhere and cannot log in again. If they are a worker, nobody will see them. If a job is under way, the other person will be told. You can undo this later. They will see this reason when they try to log in.", "সব ফোন থেকে বের হয়ে যাবেন, আর ঢুকতে পারবেন না। মিস্ত্রি হলে কেউ তাকে দেখবে না। চলতি কাজ থাকলে অন্য পক্ষ জেনে যাবেন। পরে আবার চালু করা যাবে। ঢুকতে চাইলে তিনি এই কারণটা দেখবেন।")}
      reasons={BAN_REASONS.map((r) => t(...r))} button={t("Ban", "আটকে দিন")} busy={busy} onBack={() => open()} onSend={(reason) => void change("ban", t(`${p.name} is banned.`, `${p.name}কে আটকানো হলো।`), { reason })} />
  );
  if (ask === "delete") return (
    <Sure title={t(`Delete ${p.name}’s account?`, `${of(p.name)} অ্যাকাউন্ট মুছবেন?`)} note={t("Name, number, address and photo will be deleted for good and cannot be brought back. They can join again if they want to. To keep somebody out, ban them instead.", "নাম, নম্বর, ঠিকানা আর ছবি একেবারে মুছে যাবে, আর ফেরত আসবে না। তিনি চাইলে আবার নাম লেখাতে পারবেন। ঠেকাতে চাইলে মুছবেন না, আটকে দিন।")}
      label={t(`To confirm, type the last 4 digits of the number: ${end}`, `নিশ্চিত হলে নম্বরের শেষ ৪টা সংখ্যা লিখুন: ${words.digits(end)}`)} right={(typed) => toEnDigits(typed.trim()) === end} button={t("Delete for good", "একেবারে মুছুন")} busy={busy} onBack={() => open()} onSend={() => void change("delete", t(`The account of ${p.name} is deleted.`, `${of(p.name)} অ্যাকাউন্ট মুছে ফেলা হলো।`))} />
  );
  return (
    <>
      <div className="who">{face(p)}<div><h2>{p.name}</h2><p>{work(p, words)}</p></div></div>
      {p.banned && <p className="warn">{t(`Banned since ${when(p.banned.at)}. Reason:`, `${when(p.banned.at)} থেকে আটকানো। কারণ:`)} {words.reason(p.banned.reason)}</p>}
      <Facts rows={[
        [t("Number", "নম্বর"), <span key="n" className="with-mark"><span className="whole">{words.phone(p.phone)}</span> {p.checked ? <Mark tone="good">{t("Checked", "যাচাই করা")}</Mark> : <Mark tone="wait">{t("Not checked", "যাচাই হয়নি")}</Mark>}</span>], [t("Area", "এলাকা"), words.area(p.area)], [t("Home address", "বাসার ঠিকানা"), p.address],
        [t("Visit fee", "আসার খরচ"), w && taka(w.fee)], [t("Today", "আজ"), w && (w.on ? t("Working", "কাজে আছেন") : t("Day off", "ছুটিতে"))], [t("Jobs done", "কাজ করেছেন"), w && t(`${words.num(w.jobs)} (${words.many(w.happy, "happy customer", "happy customers")})`, `${words.num(w.jobs)}টা, ${words.num(w.happy)} জন খুশি`)], [t("Earned", "পেয়েছেন"), w && taka(w.earned)],
        [t("Bookings made", "ডেকেছেন"), t(words.num(p.calls), `${words.num(p.calls)} বার`)], [t("Joined", "যোগ দিয়েছেন"), when(p.createdAt)],
      ]} />
      <div className="doings">
        <a className="btn plain small" href={`tel:${p.phone}`}><Sign name="phone" />{t("Call", "ফোন করুন")}</a>
        <Link className="btn plain small" href={contactsOf(p)}><Sign name="contacts" />{t("Contacts", "যোগাযোগ")}</Link><Link className="btn plain small" href={jobsOf(p)}><Sign name="jobs" />{t("See jobs", "কাজগুলো দেখুন")}</Link>
        <button type="button" className="btn plain small" disabled={busy} onClick={does.check}>{p.checked ? t("Undo number check", "যাচাই তুলে নিন") : t("I checked the number", "নম্বর যাচাই করেছি")}</button>
        {p.banned ? <button type="button" className="btn main small" disabled={busy} onClick={does.unban}>{t("Unban", "আবার চালু করুন")}</button>
          : <button type="button" className="btn plain small danger" onClick={() => open("ban")}>{t("Ban", "আটকে দিন")}</button>}
        <button type="button" className="btn plain small danger" onClick={() => open("delete")}>{t("Delete", "মুছে ফেলুন")}</button>
      </div>
      {!p.checked && !p.banned && <p className="soft">{t("Call the number and talk to them. If it is the right person, press “I checked the number”. Only admins can see this.", "নম্বরে ফোন করে কথা বলুন। মানুষটা ঠিক হলে “নম্বর যাচাই করেছি” চাপুন। এটা শুধু অ্যাডমিনরা দেখবেন।")}</p>}
    </>
  );
}
export function People() {
  const { t, num, many } = useWords();
  const count = ({ total, samples }: Found) => [
    (total > samples || !samples) && t(many(total - samples, "person", "people"), `${num(total - samples)} জন`), samples > 0 && t(many(samples, "sample", "samples"), `নমুনা ${num(samples)} জন`),
  ].filter(Boolean).join(", ");
  return <List<AdminPerson, Found> name="people" title={t("People", "মানুষ")} about={t("Search every account. Ban, delete or help the person behind it.", "সব অ্যাকাউন্ট এখানে খুঁজুন। দরকার হলে কাউকে আটকান, মুছুন বা সাহায্য করুন।")} count={count} hint={t("Name, number, work or area", "নাম, নম্বর, কাজ বা এলাকা")} label={(p) => p.name}
    shows={[["", t("Everyone", "সবাই")], ["workers", t("Workers", "মিস্ত্রি")], ["customers", t("Customers", "ক্রেতা")], ["unchecked", t("Number not checked", "নম্বর যাচাই হয়নি")], ["banned", t("Banned", "আটকানো")], ["sample", t("Sample workers", "নমুনা মিস্ত্রি")]]}
    row={(p, tools) => <Row p={p} tools={tools} />} detail={(p, tools, view) => (p.sample ? <Sample p={p} tools={tools} /> : <Person p={p} tools={tools} ask={view} />)} />;
}
