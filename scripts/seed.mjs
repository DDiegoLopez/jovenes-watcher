#!/usr/bin/env node
/**
 * Seeds KV with next_open_date and current estado snapshot.
 * Usage: node scripts/seed.mjs [--remote]
 */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const remote = process.argv.includes("--remote");
const flag = remote ? "--remote" : "--local";

const res = await fetch(
  "https://jovenesconstruyendoelfuturo.stps.gob.mx/focalizacion/dtmlp.js",
  { headers: { Range: "bytes=0-11000", "User-Agent": "JCF-Watcher/1.0" } },
);
const text = await res.text();

const condStatus = text.match(/cond_status:\s*'(\d+)'/)?.[1];
const estados = [...text.matchAll(
  /idedo:\s*(\d+),\s*status:\s*(\d+),\s*lstatus:\s*'([^']+)',\s*edo:\s*'([^']+)'/g,
)].map(([, idedo, status, lstatus, edo]) => ({
  idedo: Number(idedo),
  status: Number(status),
  lstatus,
  edo,
}));

const snapshot = {};
for (const e of estados) {
  snapshot[String(e.idedo)] = { status: e.status, lstatus: e.lstatus, edo: e.edo };
}

function kvPut(key, value) {
  const escaped = value.replace(/'/g, "'\\''");
  execSync(`npx wrangler kv key put "${key}" '${escaped}' --binding=JCF_STATE ${flag}`, {
    stdio: "inherit",
    cwd: new URL("..", import.meta.url).pathname,
  });
}

console.log(`Seeding KV (${remote ? "remote" : "local"})...`);
console.log(`Parsed ${estados.length} estados, cond_status=${condStatus}`);

kvPut("next_open_date", "2026-08-01");
kvPut("estado_snapshot", JSON.stringify(snapshot));

console.log("Done.");
