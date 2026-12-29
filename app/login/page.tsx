import type { Metadata } from "next";
import { Login } from "./Login";

export const metadata: Metadata = { title: "নম্বর দিয়ে ঢুকুন" };
export default async function Page({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  // Only our own pages, so a link cannot send people to another website after they sign in.
  return <Login to={(await searchParams).to === "/work" ? "/work" : "/me"} />;
}
