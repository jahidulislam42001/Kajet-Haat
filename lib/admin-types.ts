import type { TradeId } from "./trades.ts";
import type { Day, JobStatus } from "./types.ts";

/** What the server sends to the admin's screens. */
export type AdminMe = { id: string; name: string; email: string; role: string; phone: string; photo: string | null };
/** An email that was shown on the screen instead of being sent. Only on somebody's own computer. */
export type Letter = { to: string; subject: string; lines: string[]; code: string | null; links: { text: string; href: string }[]; at: number };

export type Page<T> = { items: T[]; total: number; page: number; pages: number };

/** `samples` of the `total` are sample workers. */
export type People = Page<AdminPerson> & { samples: number };

export type AdminPerson = {
  id: string; name: string; phone: string; area: string; createdAt: number;
  banned: { at: number; reason: string } | null; checked: boolean;
  /** A made-up worker, with no number, joining date or earnings. `hidden` when an admin took them off the site. */
  sample: { hidden: boolean } | null;
  /** How many times they called somebody. */
  calls: number;
  worker: { trades: TradeId[]; area: string; fee: number; on: boolean; look: number; photo: string | null; jobs: number; happy: number; earned: number } | null;
};
export type AdminJob = {
  id: string; trade: TradeId; area: string; day: Day; note: string; status: JobStatus; createdAt: number;
  /** null when the person has deleted their account. */
  customer: { id: string; name: string; phone: string } | null;
  worker: { id: string; name: string; phone: string | null; sample: boolean; /** false while they have only been asked */ yes: boolean } | null;
  fee: number | null; paid: number | null; got: number | null; mood: 1 | 2 | 3 | null;
  voice: boolean; photo: boolean; stopped: string | null;
};
export type AdminDid = {
  id: string; /** Empty when it was done from the site's mailbox. */ who: string; action: string; kind: string; target: string;
  /** The kind of work, for a job. The shelf, when many things were deleted at once. */ about: string; /** How many were deleted at once. */ count: number;
  reason: string; at: number;
};

export type Overview = {
  people: number; newPeople: number; workers: number; workersOn: number; /** Sample workers the site may show. */ samples: number;
  done: number; doneThisWeek: number; money: number; waiting: number; going: number; missed: number; cancelled: number;
  look: { unchecked: number; unhappy: number; missed: number; sample: number; banned: number };
  newest: { people: AdminPerson[]; jobs: AdminJob[]; log: AdminDid[] };
};

/** One thing in the database, already in words, in the language that was asked for. */
export type Row = { id: string; title: string; lines: [string, string][]; /** Why it cannot be deleted here. */ kept: string | null };
export type Shelf = { id: string; count: number };
export type Shelves = { shelves: Shelf[]; /** Bytes in use, when the database says so. */ used: number | null };
export type Rows = Page<Row> & { hidden: string[]; /** How many could be deleted. Typed by hand before all of them are. */ free: number };
