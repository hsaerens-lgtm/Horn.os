// A short set of screenshots for judging the room's mood (light, colour,
// materials) by eye: the wide shot in each phase and three close-ups by day.
// Written to test/out/mood-<name><suffix>.png
//
//   node test/mood-shots.mjs [suffix] [names,comma,separated] ["&weather=rain"]

import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { startServer, openPage } from "./e2e/harness.mjs";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "out");
mkdirSync(OUT, { recursive: true });

const WIDE = [[0.9, 1.46, 0.98], [-0.82, 1.0, -1.5]];
const CLOSE = {
  desk: [[-0.72, 1.08, -1.1], [-0.72, 0.76, -1.62]],
  shelf: [[0.6, 1.2, -0.4], [1.0, 0.95, -1.95]],
  corner: [[-1.2, 1.3, -0.6], [-2.05, 0.9, -1.75]],
  floor: [[0.6, 1.5, 1.2], [-0.7, 0.0, -0.6]],
  cat: [[-1.55, 1.12, -0.05], [-2.2, 0.86, -0.62]],
  cat2: [[-1.45, 0.98, -0.95], [-2.2, 0.84, -0.62]],
  window: [[-1.2, 1.55, -0.3], [-8, 0.2, -1.2]],
  pc: [[-0.25, 1.25, -0.75], [-0.8, 0.98, -1.85]],
  tower: [[0.3, 0.62, -0.85], [-0.32, 0.24, -1.82]],
  chair: [[0.35, 1.05, 0.15], [-0.68, 0.5, -1.06]],
  armchair: [[-0.2, 1.25, 1.35], [-1.55, 0.45, 0.35]],
  street: [[-1.9, 1.5, -0.6], [-9, -6, -0.9]],
};

const suffix = process.argv[2] ?? "";
const only = process.argv[3] ? process.argv[3].split(",") : null;
const want = (n) => !only || only.includes(n);
const server = await startServer(4346);
const extra = process.argv[4] ?? ""; // e.g. "&weather=rain"
const { page, errors, failed, close } = await openPage(`${server.url}?debug=1&phase=day${extra}`, { width: 1440, height: 900 });
const shot = async (name) => {
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(OUT, `mood-${name}${suffix}.png`), timeout: 180000 });
  console.log(`mood-${name}${suffix}.png`);
};
try {
  await page.waitForFunction(() => document.getElementById("loader")?.classList.contains("hidden"), null, { timeout: 180000 });
  await page.waitForTimeout(1500);
  await page.evaluate((p) => window.__debug.pin(...p), WIDE);
  if (want("day")) await shot("day");
  for (const [name, p] of Object.entries(CLOSE)) {
    if (!want(name)) continue;
    await page.evaluate((p) => window.__debug.pin(...p), p);
    await shot(name);
  }
  await page.evaluate((p) => window.__debug.pin(...p), WIDE);
  for (const phase of ["sunset", "night"]) {
    if (!want(phase)) continue;
    await page.evaluate((ph) => window.__office.setPhase(ph, 10), phase);
    await page.waitForTimeout(500);
    await shot(phase);
    for (const view of ["window", "street"]) {
      if (!want(`${phase}-${view}`)) continue;
      await page.evaluate((p) => window.__debug.pin(...p), CLOSE[view]);
      await shot(`${phase}-${view}`);
      await page.evaluate((p) => window.__debug.pin(...p), WIDE);
    }
    if (want(`${phase}-desk`)) {
      await page.evaluate((p) => window.__debug.pin(...p), CLOSE.desk);
      await shot(`${phase}-desk`);
      await page.evaluate((p) => window.__debug.pin(...p), WIDE);
    }
  }
  if (want("focus")) {
    await page.evaluate(() => window.__office.setPhase("day", 10));
    await page.evaluate(() => window.__debug.pin(null));
    await page.evaluate(() => window.__office.focus());
    await page.waitForTimeout(1800);
    await shot("focus");
  }
  if (errors.length) console.log("errors:", errors.join(" | "));
  if (failed.length) console.log("failed:", failed.join(" | "));
} finally {
  await close();
  server.stop();
}
