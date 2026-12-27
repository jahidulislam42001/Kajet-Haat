import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { tradeById, TRADES } from "@/lib/trades";
import { Find } from "./Find";

type Props = { params: Promise<{ trade: string }> };
export const generateStaticParams = () => TRADES.map((t) => ({ trade: t.id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: tradeById((await params).trade)?.bn };
}
export default async function Page({ params }: Props) {
  const t = tradeById((await params).trade);
  if (!t) notFound();
  return <Find trade={t} />;
}
