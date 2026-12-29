import type { Metadata } from "next";
import { Suspense } from "react";
import { Log } from "./Log";
export const metadata: Metadata = { title: "Activity log" };
export default function Page() { return <Suspense><Log /></Suspense>; }
