/**
 * Valida los datos: esquemas Zod por registro + integridad referencial + ciclos.
 * Sale con código 1 si hay cualquier problema (lo usa la CI).
 */
import { checkIntegrity } from "../src/model";
import { loadCurated, loadGenerated } from "./lib/data";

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

const counts = Object.entries({ ...curated.data, ...generated.data })
  .filter(([, list]) => list.length > 0)
  .map(([name, list]) => `${name}: ${list.length}`)
  .join(", ");
console.log(`✔ Datos válidos (${counts || "sin registros"})`);
