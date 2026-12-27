import type { Metadata } from "next";
import { Mine } from "./Mine";
export const metadata: Metadata = { title: "আমার ডাকা কাজ" };
export default function Page() { return <Mine />; }
