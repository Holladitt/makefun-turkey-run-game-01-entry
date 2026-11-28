// main.ts — build the GOBBLE RUN v2 dossier for make.fun.
// Copies game/ and screenshots/ into the output directory, then writes
// dossier.json with buildDossier from vendor/makefun-game.ts.
// Deterministic: the same repo state always produces the same bytes.
// Usage: MAKEFUN_OUTPUT_DIR=out node main.ts
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 4194304 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

async function main(): Promise<void> {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const repoRoot = path.dirname(fileURLToPath(import.meta.url));
  fs.mkdirSync(outDir, { recursive: true });
  // Clear previous copies so a shrunken game/ leaves no stale files.
  fs.rmSync(path.join(outDir, "game"), { recursive: true, force: true });
  fs.rmSync(path.join(outDir, "screenshots"), { recursive: true, force: true });
  // Copy the game and the screenshots into the output directory.
  fs.cpSync(path.join(repoRoot, "game"), path.join(outDir, "game"), {
    recursive: true,
    force: true,
  });
  fs.cpSync(path.join(repoRoot, "screenshots"), path.join(outDir, "screenshots"), {
    recursive: true,
    force: true,
  });
  const dossier = await buildDossier(outDir, CAPS);
  const bytes = typeof dossier === "string"
    ? Buffer.from(dossier, "utf-8")
    : Buffer.from(dossier as Uint8Array);
  fs.writeFileSync(path.join(outDir, "dossier.json"), bytes);
  console.log("dossier written: " + path.join(outDir, "dossier.json") + " (" + bytes.length + " bytes)");
}

main();
