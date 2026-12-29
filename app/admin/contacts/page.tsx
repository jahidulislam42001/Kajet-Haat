import type { Metadata } from "next";
import { Suspense } from "react";
import { Contacts } from "./Contacts";
export const metadata: Metadata = { title: "Contacts" };
export default function Page() { return <Suspense><Contacts /></Suspense>; }
