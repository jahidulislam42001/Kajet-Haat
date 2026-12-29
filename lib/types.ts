import type { TradeId } from "./trades.ts";

/** What the server sends to the screens. */
export type Day = "now" | "today" | "tomorrow";
/** "missed" means nobody could come: the chosen worker said no, or the time ran out. */
export type JobStatus = "open" | "accepted" | "done" | "cancelled" | "missed";

/** A worker as customers see them. */
export type Worker = {
  id: string; name: string; trade: TradeId; area: string;
  /** Taka for coming to look at the job. */
  fee: number;
  /** How many customers were happy, and how many jobs were done. */
  happy: number; jobs: number;
  /** Chooses the drawn figure when there is no photo. 1000 and above are women. */
  look: number; photo: string | null;
  /** Made up, so the site is not empty before real people join. */
  sample: boolean;
};

/** The worker on one job. The phone number is there only after they said yes. */
export type JobWorker = { id: string; name: string; look: number; photo: string | null; sample: boolean; phone: string | null; gone: boolean };

export type Job = {
  id: string; trade: TradeId; area: string; address: string; day: Day; note: string;
  voice: string | null; photo: string | null;
  /** The worker the customer chose. null means "tell everyone nearby". */
  asked: JobWorker | null;
  worker: JobWorker | null;
  fee: number | null; status: JobStatus; paid: number | null; mood: 1 | 2 | 3 | null; createdAt: number;
  /** Why an admin stopped it, if one did. */
  stopped: string | null;
};

/** A job as the worker sees it. The address and phone number arrive only after the worker says yes. */
export type Offer = {
  id: string; trade: TradeId; area: string; note: string; voice: string | null; photo: string | null;
  name: string; day: Day; fee: number; forMe: boolean; address: string | null; phone: string | null;
};
export type WorkerMe = {
  trades: TradeId[]; area: string; fee: number; photo: string | null; look: number; on: boolean;
  offers: Offer[]; active: Offer | null; jobsDone: number; earned: number;
  /** A job this worker was going to, until the customer cancelled it. */
  calledOff: { id: string; name: string; /** by an admin, not by the customer */ stopped: boolean } | null;
};
export type Me = { name: string; phone: string; area: string; address: string; jobs: Job[]; worker: WorkerMe | null };
