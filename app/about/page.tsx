import type { Metadata } from "next";
import { Soon } from "@/components/Soon";

export const metadata: Metadata = { title: "আমাদের কথা", robots: { index: false } };
export default function Page() { return <Soon title="আমাদের কথা" />; }
