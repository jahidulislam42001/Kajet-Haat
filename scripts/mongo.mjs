/** A free MongoDB on this computer, for trying things out and for the tests. It is downloaded the first time (about 900 MB). */
import { homedir } from "node:os";
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { MongoMemoryServer } from "mongodb-memory-server-core";

const cache = join(homedir(), ".cache");
/** keep: a name for a database that is still there next time. Without it everything is thrown away at the end. */
export async function startMongo(keep) {
  const dbPath = keep && join(cache, keep);
  if (dbPath) mkdirSync(dbPath, { recursive: true });
  return MongoMemoryServer.create({
    binary: { downloadDir: join(cache, "mongodb-binaries") },
    instance: dbPath ? { dbPath, storageEngine: "wiredTiger", port: 27018 } : {},
  });
}
