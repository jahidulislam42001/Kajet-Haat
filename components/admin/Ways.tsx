"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWords } from "@/lib/admin";

/** The two ways in: log in, or sign up. */
export function Ways() {
  const { t } = useWords();
  const path = usePathname();
  return (
    <>
      <h1>{t("Admin", "অ্যাডমিন")}</h1>
      <nav className="ways" aria-label={t("Log in or sign up", "লগ ইন বা সাইন আপ")}>
        {[["/admin", t("Log in", "লগ ইন")], ["/admin/signup", t("Sign up", "সাইন আপ")]].map(([href, text]) => <Link key={href} href={href} replace aria-current={path === href ? "page" : undefined}>{text}</Link>)}
      </nav>
    </>
  );
}
