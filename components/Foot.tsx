"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BRAND } from "@/lib/brand";

const LINKS = [["/about", "আমাদের কথা"], ["/feedback", "মতামত"], ["/contact", "যোগাযোগ"], ["/admin", "অ্যাডমিন"]];

/** The small footer under every page. While somebody answers questions or waits for a worker it stays out of the way (globals.css). */
export function Foot() {
  const path = usePathname();
  if (path.startsWith("/admin")) return null;
  return (
    <footer className="foot">
      <nav aria-label="আরও পাতা"><b>{BRAND.name}</b>{LINKS.map(([href, text]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{text}</Link>)}</nav>
      <p>যাদের নামের পাশে “নমুনা” লেখা, তারা আসল মানুষ নন। শুধু দেখানোর জন্য রাখা।</p>
    </footer>
  );
}
