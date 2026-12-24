/**
 * Valida los datos: esquemas Zod por registro + integridad referencial + ciclos.
 * Sale con código 1 si hay cualquier problema (lo usa la CI).
 */
import { existsSync } from "node:fs";
import { checkReachability } from "../src/engine/reachability";
import { checkIntegrity, checkMapIntegrity, progressNodes } from "../src/model";
import { loadProgress, loadGenerated, loadMap } from "./lib/data";
import { collectImageUses } from "./lib/game-images";

const curated = loadProgress();
const generated = loadGenerated();
const map = loadMap();
const loadErrors = [...curated.errors, ...generated.errors, ...map.errors];

if (loadErrors.length > 0) {
  console.error(`✖ ${loadErrors.length} error(es) de esquema:\n`);
  for (const e of loadErrors) console.error(`  ${e.file}  ${e.message}`);
  process.exit(1);
}

const issues = [
  ...checkIntegrity(curated.data, generated.data),
  ...checkMapIntegrity(curated.data, generated.data, map.data),
];
if (issues.length > 0) {
  console.error(`✖ ${issues.length} problema(s) de integridad:\n`);
  for (const i of issues) console.error(`  ${i.collection} [${i.id}]  ${i.message}`);
  process.exit(1);
}

// Con las referencias ya comprobadas, se juega: a todo se llega y los finales se pueden completar.
const unplayable = checkReachability(progressNodes(curated.data), curated.data.npcs, curated.data.endings);
if (unplayable.length > 0) {
  console.error(`✖ ${unplayable.length} problema(s) al jugar los datos:\n`);
  for (const i of unplayable) console.error(`  ${i.collection} [${i.id}]  ${i.message}`);
  process.exit(1);
}

// Cada imagen usada tiene que existir en public/media/game/.
const missing = collectImageUses(curated.data).filter(
  (u) => !existsSync(new URL(`../public/media/game/${u.file}`, import.meta.url)),
);
if (missing.length > 0) {
  console.error(`✖ ${missing.length} imagen(es) que no existen en public/media/game/:\n`);
  for (const m of missing) console.error(`  ${m.collection} [${m.id}]  ${m.file}`);
  console.error("\nSi la imagen se ha retirado, borra también el campo image de esos registros.");
  process.exit(1);
}

const counts = Object.entries({ ...curated.data, ...generated.data, ...map.data })
  .filter(([, list]) => list.length > 0)
  .map(([name, list]) => `${name}: ${list.length}`)
  .join(", ");
console.log(`✔ Datos válidos (${counts || "sin registros"})`);
