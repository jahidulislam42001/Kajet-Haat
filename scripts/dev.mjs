/**
 * npm run dev: starts the site, and a database on this computer unless .env.local names another one.
 * npm run preview: the same with the finished build, which also opens on a phone in the same Wi-Fi.
 */
import { spawn } from "node:child_process";

try { process.loadEnvFile(".env.local"); } catch { /* no such file: use the database on this computer */ }

let mongo;
if (!process.env.MONGODB_URI) {
  const { startMongo } = await import("./mongo.mjs");
  mongo = await startMongo("kajer-haat-db");
  process.env.MONGODB_URI = mongo.getUri("kajer-haat");
  process.env.KAJER_HAAT_LOCAL = "1"; // the admin page offers a demo admin, and shows emails instead of sending them
  console.log("Database: on this computer (nothing here reaches the real site)");
}
const [mode = "dev", ...rest] = process.argv.slice(2);
const site = spawn(process.execPath, ["node_modules/next/dist/bin/next", mode, ...rest], { stdio: "inherit" });
site.on("exit", async (code) => { await mongo?.stop({ doCleanup: false }); process.exit(code ?? 0); });
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => site.kill());
