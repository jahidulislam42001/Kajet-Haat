import type { Metadata, Viewport } from "next";
import "@fontsource-variable/baloo-da-2";
import "@fontsource-variable/anek-bangla";
import "./globals.css";
import { BRAND } from "@/lib/brand";
import { Header } from "@/components/Shell";

export const metadata: Metadata = {
  title: { default: `${BRAND.name}: ${BRAND.line}`, template: `%s | ${BRAND.name}` },
  description: "পানি, লাইট, রং, কাঠ, এসি বা পরিষ্কার: ছবিতে চাপ দিয়ে কাছের কাজের লোক ডাকুন।",
};
export const viewport: Viewport = { themeColor: "#DB1A6B", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <body>
        <a className="skip" href="#main">মূল অংশে যান</a>
        <Header />
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
