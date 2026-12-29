import type { Metadata } from "next";
import { Glance } from "./Glance";
export const metadata: Metadata = { title: { absolute: "Dashboard | Kajer Haat admin" } };
export default function Page() { return <Glance />; }
