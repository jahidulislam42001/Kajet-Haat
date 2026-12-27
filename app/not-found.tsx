import Link from "next/link";
export default function NotFound() {
  return <section className="page narrow empty"><h1>এই পাতাটা নেই</h1><p>হোমে গিয়ে ছবিতে চাপ দিন, কাজের লোক পেয়ে যাবেন।</p><Link className="btn main" href="/">হোমে যান</Link></section>;
}
