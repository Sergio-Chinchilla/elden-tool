/**
 * Une data/generated + data/curated y escribe public/data:
 *   - un JSON minificado por colección, con hash de contenido en el nombre (caché)
 *   - manifest.json con la versión de datos y el nombre de cada fichero
 * Si los datos no son válidos, no escribe nada y sale con código 1.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  checkIntegrity,
  checkMapIntegrity,
  progressNodes,
  type CatalogItem,
  type DataManifest,
} from "../src/model";
import { autoTags } from "./lib/auto-tags";
import { stripEditorNotes } from "./lib/editor-notes";
import { loadProgress, loadGenerated, loadMap, OUTPUT_DIR, ROOT } from "./lib/data";

const curated = loadProgress();
const generated = loadGenerated();
const map = loadMap();
const errors = [
  ...curated.errors.map((e) => `${e.file}  ${e.message}`),
  ...generated.errors.map((e) => `${e.file}  ${e.message}`),
  ...map.errors.map((e) => `${e.file}  ${e.message}`),
  ...[
    ...checkIntegrity(curated.data, generated.data),
    ...checkMapIntegrity(curated.data, generated.data, map.data),
  ].map((i) => `${i.collection} [${i.id}]  ${i.message}`),
];
if (errors.length > 0) {
  console.error("✖ Los datos no son válidos; ejecuta `npm run data:validate` para ver el detalle.");
  for (const e of errors.slice(0, 10)) console.error(`  ${e}`);
  process.exit(1);
}

const extras = new Map(curated.data["item-extras"].map((e) => [e.id, e]));
const items: CatalogItem[] = Object.values(generated.data)
  .flat()
  .map((item) => {
    const extra = extras.get(item.id);
    const tags = [...new Set([...autoTags(item), ...(extra?.tags ?? [])])];
    return { ...item, tags, acquisition: extra?.acquisition, image: extra?.image };
  });

const collections = {
  regions: curated.data.regions,
  nodes: progressNodes(curated.data),
  npcs: curated.data.npcs,
  endings: curated.data.endings,
  tags: curated.data.tags,
  items,
  builds: curated.data.builds,
  // Un solo fichero para el mapa: la web lo descarga aparte (src/data/loadMap.ts).
  map: map.data,
} satisfies Record<keyof DataManifest["files"], unknown>;

const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { version: string };

rmSync(OUTPUT_DIR, { recursive: true, force: true });
mkdirSync(OUTPUT_DIR, { recursive: true });

const files = {} as DataManifest["files"];
for (const [name, list] of Object.entries(collections) as [keyof DataManifest["files"], unknown][]) {
  // Los avisos «VERIFICAR» son para el editor: no se publican.
  const json = JSON.stringify(stripEditorNotes(list));
  const hash = createHash("sha256").update(json).digest("hex").slice(0, 10);
  const fileName = `${name}.${hash}.json`;
  writeFileSync(join(OUTPUT_DIR, fileName), json);
  files[name] = fileName;
}

const manifest: DataManifest = { dataVersion: pkg.version, files };
writeFileSync(join(OUTPUT_DIR, "manifest.json"), JSON.stringify(manifest, null, 2));

console.log(
  `✔ public/data generado (datos v${pkg.version}): ` +
    Object.entries(collections)
      .map(([name, list]) => `${name} ${Array.isArray(list) ? list.length : "✔"}`)
      .join(", "),
);
