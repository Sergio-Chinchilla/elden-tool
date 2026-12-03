/**
 * Exporta los esquemas Zod de data/curated a JSON Schema (data/schemas/*.schema.json).
 * Cada YAML los referencia en su primera línea, así que el editor (VS Code con la
 * extensión YAML de Red Hat) autocompleta campos y marca errores al escribir.
 *
 * Los esquemas Zod de src/model son la única fuente de verdad: no edites los JSON a mano.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { CURATED_COLLECTIONS, GeneratedItemSchema, SaveFileSchema } from "../src/model";
import { ROOT } from "./lib/data";

const outDir = join(ROOT, "data", "schemas");
mkdirSync(outDir, { recursive: true });

const write = (name: string, schema: z.ZodType, title: string) => {
  const json = z.toJSONSchema(schema, { target: "draft-2020-12", unrepresentable: "any", io: "input" });
  const withTitle = { title, ...json };
  writeFileSync(join(outDir, `${name}.schema.json`), JSON.stringify(withTitle, null, 2) + "\n");
};

for (const [name, schema] of Object.entries(CURATED_COLLECTIONS)) {
  write(name, z.array(schema), `Elden Tool · data/curated/${name}.yaml`);
}
write("generated-items", z.array(GeneratedItemSchema), "Elden Tool · data/generated/*.json");
write("save-file", SaveFileSchema, "Elden Tool · partida guardada");

console.log(`✔ JSON Schema exportados en data/schemas (${Object.keys(CURATED_COLLECTIONS).length + 2})`);
