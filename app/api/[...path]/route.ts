import { handle } from "@/server/api";

/** One door for the whole server. What happens behind it is in server/api.ts. */
export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
