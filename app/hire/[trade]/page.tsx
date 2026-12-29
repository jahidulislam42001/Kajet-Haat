import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { tradeById } from "@/lib/trades";
import { connect } from "@/server/db";
import { oneWorker } from "@/server/work";
import { Hire } from "./Hire";

export const metadata: Metadata = { title: "কাজের লোক ডাকুন" };
export default async function Page({ params, searchParams }: { params: Promise<{ trade: string }>; searchParams: Promise<{ w?: string }> }) {
  const trade = tradeById((await params).trade);
  if (!trade) notFound();
  const { w } = await searchParams;
  // Sample workers are known without the database, so the page also opens while it cannot be reached.
  const worker = await connect().catch(() => null).then(() => oneWorker(typeof w === "string" ? w : undefined, trade.id)).catch(() => null);
  return <Hire trade={trade} worker={worker} />;
}
