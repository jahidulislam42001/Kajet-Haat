import type { Metadata } from "next";
import { Glance } from "./Glance";
export const metadata: Metadata = { title: { absolute: "Overview | Kajer Haat admin" } };
export default function Page() { return <Glance />; }
