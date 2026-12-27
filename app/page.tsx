import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { TRADES } from "@/lib/trades";
import { WORKERS } from "@/lib/people";
import { House } from "@/components/House";
import { HomeAsk, OnTheWay } from "@/components/HomeAsk";
import { Speak } from "@/components/Voice";
import { Thing } from "@/components/Thing";
import { Portrait } from "@/components/Portrait";
import { Face } from "@/components/Icons";

const CREW = ["mirpur-plumber-0", "mirpur-cleaner-5", "mirpur-electrician-1", "mirpur-painter-2", "mirpur-mason-0"];

export default function Home() {
  const crew = CREW.map((id) => WORKERS.find((w) => w.id === id)!);
  return (
    <>
      <OnTheWay />
      <section className="hero">
        <div className="hero-words">
          <h1>কী নষ্ট হয়েছে? ছবিতে চাপ দিন।</h1>
          <p>কাছের মিস্ত্রি আপনার বাসায় চলে আসবে।</p>
          <HomeAsk />
          <Speak wide text="কী নষ্ট হয়েছে? বাসার ছবিতে যেটা নষ্ট, সেটায় চাপ দিন। কাছের মিস্ত্রি আপনার বাসায় চলে আসবে।" />
        </div>
        <House />
      </section>

      <section className="page">
        <h2>কার কাজ লাগবে?</h2>
        <ul className="trades">
          {TRADES.map((t) => (
            <li key={t.id}><Link href={`/find/${t.id}`} style={{ background: t.color }}><Thing id={t.id} /><span>{t.bn}</span></Link></li>
          ))}
        </ul>
      </section>

      <section className="page how">
        <h2>তিন ধাপে কাজ শেষ</h2>
        <ol>
          <li>
            <div className="how-art" style={{ background: "#A9E6F6" }}><Thing id="plumber" size={104} /><svg className="hand" viewBox="0 0 60 70" aria-hidden="true" fill="#D9A06F" stroke="#221A57" strokeWidth="3.500" strokeLinejoin="round" strokeLinecap="round"><path d="M22 34V9a5 5 0 0 1 10 0v20l16 4c5 1 7 4 6 9l-3 14c-1 6-5 9-10 9H30c-4 0-7-2-9-5L8 43c-2-4 3-8 7-5z" /><path d="M32 29v8M41 32v6" /></svg></div>
            <h3>ছবিতে চাপ দিন</h3><p>যেটা নষ্ট, সেটার ছবি বেছে নিন। মুখেও বলতে পারেন।</p>
          </li>
          <li>
            <div className="how-art" style={{ background: "#FFE08A" }}><Portrait look={crew[0].look} className="p1" /><Portrait look={crew[1].look} className="p2" /><Portrait look={crew[2].look} className="p3" /></div>
            <h3>মানুষ বেছে নিন</h3><p>আগেই দেখবেন কত টাকা লাগবে, আর কতজন তার কাজে খুশি।</p>
          </li>
          <li>
            <div className="how-art" style={{ background: "#A6E8C8" }}><span className="note n500">৫০০</span><Face mood={3} size={92} /></div>
            <h3>কাজ শেষে টাকা দিন</h3><p>টাকা সরাসরি মিস্ত্রির হাতে দেবেন। আগে কিছু দিতে হবে না।</p>
          </li>
        </ol>
      </section>

      <section className="crew">
        <div className="crew-words">
          <h2>আপনি কি মিস্ত্রি? এখানে কাজ পাবেন।</h2>
          <p>নাম লিখাতে টাকা লাগে না। কাজের পুরো টাকা আপনার।</p>
          <Link href="/join" className="btn sun">কাজ পেতে নাম লিখান</Link>
        </div>
        <div className="crew-row" aria-hidden="true">{crew.map((w) => <Portrait key={w.id} look={w.look} />)}</div>
      </section>

      <footer className="foot">
        <b>{BRAND.name}</b>
        <p>এটি দেখানোর জন্য তৈরি। এখানকার মিস্ত্রি ও ক্রেতারা নমুনা, আসল মানুষ নন।</p>
      </footer>
    </>
  );
}
