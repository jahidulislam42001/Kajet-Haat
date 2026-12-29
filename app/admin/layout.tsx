import type { Metadata, Viewport } from "next";
import { Frame } from "@/components/admin/Frame";
import "./admin.css";

export const metadata: Metadata = {
  title: { default: "Kajer Haat admin", template: "%s | Kajer Haat admin" }, robots: { index: false, follow: false },
  referrer: "no-referrer", // emailed links carry a secret
};
export const viewport: Viewport = { themeColor: "#1c2b52" };
export default function Layout({ children }: { children: React.ReactNode }) { return <Frame>{children}</Frame>; }
