/**
 * Valida los datos: esquemas Zod por registro + integridad referencial + ciclos.
 * Sale con código 1 si hay cualquier problema (lo usa la CI).
 */
import { existsSync } from "node:fs";
import { checkIntegrity } from "../src/model";
import { loadCurated, loadGenerated } from "./lib/data";
import { collectImageUses } from "./lib/game-images";

const curated = loadCurated();
const generated = loadGenerated();
const loadErrors = [...curated.errors, ...generated.errors];

if (loadErrors.length > 0) {
  console.error(`✖ ${loadErrors.length} error(es) de esquema:\n`);
  for (const e of loadErrors) console.error(`  ${e.file}  ${e.message}`);
  process.exit(1);
}

const issues = checkIntegrity(curated.data, generated.data);
if (issues.length > 0) {
  console.error(`✖ ${issues.length} problema(s) de integridad:\n`);
  for (const i of issues) console.error(`  ${i.collection} [${i.id}]  ${i.message}`);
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

const counts = Object.entries({ ...curated.data, ...generated.data })
  .filter(([, list]) => list.length > 0)
  .map(([name, list]) => `${name}: ${list.length}`)
  .join(", ");
console.log(`✔ Datos válidos (${counts || "sin registros"})`);
