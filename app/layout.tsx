import type { Metadata, Viewport } from "next";
import "@fontsource-variable/anek-bangla/wdth.css";
import "./globals.css";
import { BRAND } from "@/lib/brand";
import { ArtDefs } from "@/components/ArtDefs";
import { Foot } from "@/components/Foot";
import { Header } from "@/components/Shell";

export const metadata: Metadata = {
  title: { default: `${BRAND.name}: ${BRAND.line}`, template: `%s | ${BRAND.name}` },
  description: "পানি, লাইট, রং, কাঠ, এসি বা পরিষ্কার: ছবিতে চাপ দিয়ে কাছের কাজের লোক ডাকুন।",
};
export const viewport: Viewport = { themeColor: "#0C2D35", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <body>
        <ArtDefs />
        <Header />
        <main id="main">{children}</main>
        <Foot />
      </body>
    </html>
  );
}
