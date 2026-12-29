import type { Metadata } from "next";
import { Suspense } from "react";
import { Database } from "./Database";
export const metadata: Metadata = { title: "Database" };
export default function Page() { return <Suspense><Database /></Suspense>; }
