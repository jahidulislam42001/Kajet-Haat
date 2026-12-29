import type { Metadata } from "next";
import { Frame } from "@/components/admin/Frame";
import "./admin.css";

export const metadata: Metadata = {
  title: { default: "Kajer Haat admin", template: "%s | Kajer Haat admin" }, robots: { index: false, follow: false },
  referrer: "no-referrer", // emailed links carry a secret
};
export default function Layout({ children }: { children: React.ReactNode }) { return <Frame>{children}</Frame>; }
