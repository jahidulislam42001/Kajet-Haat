import type { Metadata } from "next";
import { Suspense } from "react";
import { Log } from "./Log";
export const metadata: Metadata = { title: "Log" };
export default function Page() { return <Suspense><Log /></Suspense>; }
