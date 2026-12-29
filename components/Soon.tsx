import Link from "next/link";

/** Holds the place of a page whose words are not written yet. */
export const Soon = ({ title }: { title: string }) => (
  <section className="page narrow empty"><h1>{title}</h1><p>এই পাতার লেখা শিগগিরই আসছে।</p><Link className="btn main" href="/">হোমে যান</Link></section>
);
