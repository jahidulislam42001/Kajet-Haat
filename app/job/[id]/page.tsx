import type { Metadata } from "next";
import { JobLive } from "./JobLive";

export const metadata: Metadata = { title: "আপনার কাজ" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <JobLive id={(await params).id} />;
}
