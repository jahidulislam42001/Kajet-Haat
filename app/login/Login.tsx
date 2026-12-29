"use client";
import { useRouter } from "next/navigation";
import { PhoneCheck } from "@/components/Forms";
import { Speak } from "@/components/Voice";

/** For somebody who has been here before, on a new phone. */
export function Login({ to }: { to: string }) {
  const router = useRouter();
  return (
    <section className="page narrow stack">
      <div className="line"><h1>নম্বর দিয়ে ঢুকুন</h1><Speak text="আপনার মোবাইল নম্বর লিখুন। তারপর আপনার চার সংখ্যার গোপন পিন দিন।" /></div>
      <PhoneCheck onDone={() => router.replace(to)} />
    </section>
  );
}
