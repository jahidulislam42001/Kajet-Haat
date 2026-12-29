import type { Metadata } from "next";
import { Suspense } from "react";
import { Request } from "./Request";
export const metadata: Metadata = { title: "New admin" };
export default function Page() { return <Suspense><Request /></Suspense>; }
