import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { tradeById } from "@/lib/trades";
import { workerById } from "@/lib/people";
import { Hire } from "./Hire";

export const metadata: Metadata = { title: "কাজের লোক ডাকুন" };
export default async function Page({ params, searchParams }: { params: Promise<{ trade: string }>; searchParams: Promise<{ w?: string }> }) {
  const trade = tradeById((await params).trade);
  if (!trade) notFound();
  const w = workerById((await searchParams).w);
  return <Hire trade={trade} worker={w?.trade === trade.id ? w : null} />;
}
