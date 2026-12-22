// `npm run dev`: pornește baza de date locală (dacă nu e deja pornită), apoi site-ul.
// Când oprești site-ul (Ctrl+C), se oprește și baza pornită de aici.
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { connect } from "node:net";

const PORT = 54322;

function portOpen(): Promise<boolean> {
  return new Promise((resolve) => {
    const s = connect(PORT, "127.0.0.1");
    s.once("connect", () => { s.destroy(); resolve(true); });
    s.once("error", () => resolve(false));
  });
}

let db: ChildProcess | null = null;

if (await portOpen()) {
  console.log(`Baza de date locală e deja pornită (port ${PORT}).`);
} else {
  console.log("Pornesc baza de date locală…");
  db = spawn(
    process.execPath,
    [
      "node_modules/@electric-sql/pglite-socket/dist/scripts/server.js",
      "--db=./data/pgdata",
      `--port=${PORT}`,
      "--max-connections=4",
    ],
    { stdio: "inherit" },
  );
  db.once("exit", (code) => {
    if (code) console.error(`Baza de date locală s-a oprit (cod ${code}).`);
  });
  const until = Date.now() + 60_000;
  while (!(await portOpen())) {
    if (db.exitCode !== null || Date.now() > until) {
      console.error("Baza de date locală nu a pornit.");
      process.exit(1);
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  console.log("Baza de date locală e pornită.");
}

spawnSync(process.execPath, ["scripts/poze.mjs"], { stdio: "inherit" });

const site = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "dev", ...process.argv.slice(2)],
  { stdio: "inherit" },
);

const stop = () => {
  site.kill();
  db?.kill();
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
site.once("exit", (code) => {
  db?.kill();
  process.exit(code ?? 0);
});
