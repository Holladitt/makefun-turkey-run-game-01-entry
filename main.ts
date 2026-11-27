// main.ts — build entry: copy game/ + screenshots/ into the output dir
// and write dossier.json via buildDossier from vendor/makefun-game.ts.
// Node 22, stdlib only, no network, fully deterministic: two runs with
// different output dirs write byte-identical output.

import { cp, mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const HERE = dirname(fileURLToPath(import.meta.url));

async function copyTree(src: string, dst: string): Promise<void> {
  await mkdir(dst, { recursive: true });
  const entries = await readdir(src, { withFileTypes: true });
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const e of entries) {
    const from = join(src, e.name);
    const to = join(dst, e.name);
    if (e.isDirectory()) await copyTree(from, to);
    else if (e.isFile()) await cp(from, to);
    else throw new Error(`unsupported entry (not a file or dir): ${from}`);
  }
}

async function main(): Promise<void> {
  const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");
  const gameDir = join(HERE, "game");
  const shotsDir = join(HERE, "screenshots");

  // Sanity: game/index.html must exist before we build anything.
  await stat(join(gameDir, "index.html"));

  await mkdir(outputDir, { recursive: true });
  await copyTree(gameDir, join(outputDir, "game"));
  await copyTree(shotsDir, join(outputDir, "screenshots"));

  const caps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 4194304 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
  const dossier = buildDossier(outputDir, caps);
  const dossierPath = join(outputDir, "dossier.json");
  await writeFile(dossierPath, dossier);
  // Read back what landed on disk and confirm it is exactly what
  // buildDossier produced — the gate compares dossier.json byte-for-byte.
  const onDisk = await readFile(dossierPath);
  if (!onDisk.equals(dossier)) {
    throw new Error(`dossier.json on disk differs from buildDossier output (${onDisk.length} vs ${dossier.length} bytes)`);
  }
  console.log(`dossier written: ${dossierPath} (${dossier.length} bytes, verified)`);
}

await main();
