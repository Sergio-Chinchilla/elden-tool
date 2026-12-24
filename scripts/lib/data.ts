import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import {
  CURATED_COLLECTIONS,
  CollectibleSchema,
  GENERATED_COLLECTIONS,
  type CuratedCollectionName,
  type CuratedData,
  type GeneratedCollectionName,
  type GeneratedData,
  MAP_FILES,
  MapDataSchema,
  type MapData,
} from "../../src/model";

export const ROOT = join(import.meta.dirname, "..", "..");
export const CURATED_DIR = join(ROOT, "data", "curated");
export const GENERATED_DIR = join(ROOT, "data", "generated");
export const OUTPUT_DIR = join(ROOT, "public", "data");

export interface LoadError {
  file: string;
  message: string;
}

export interface LoadResult<T> {
  data: T;
  errors: LoadError[];
}

function formatZodError(error: z.ZodError, records: unknown[]): string[] {
  return error.issues.map((issue) => {
    const [index, ...rest] = issue.path;
    const record = typeof index === "number" ? records[index] : undefined;
    const id =
      record && typeof record === "object" && "id" in record ? String(record.id) : `#${String(index)}`;
    const field = rest.length > 0 ? rest.join(".") : "(registro)";
    return `[${id}] ${field}: ${issue.message}`;
  });
}

function loadList<S extends z.ZodType>(
  file: string,
  raw: unknown,
  schema: S,
  errors: LoadError[],
): z.infer<S>[] {
  if (raw === null || raw === undefined) return [];
  if (!Array.isArray(raw)) {
    errors.push({ file, message: "el fichero debe contener una lista" });
    return [];
  }
  const result = z.array(schema).safeParse(raw);
  if (!result.success) {
    for (const message of formatZodError(result.error, raw)) errors.push({ file, message });
    return [];
  }
  return result.data;
}

/** Lee data/curated/*.yaml. Un fichero que no existe cuenta como lista vacía. */
export function loadCurated(dir = CURATED_DIR): LoadResult<CuratedData> {
  const errors: LoadError[] = [];
  const data = {} as Record<CuratedCollectionName, unknown[]>;
  for (const [name, schema] of Object.entries(CURATED_COLLECTIONS) as [CuratedCollectionName, z.ZodType][]) {
    const file = `curated/${name}.yaml`;
    const path = join(dir, `${name}.yaml`);
    let raw: unknown = [];
    if (existsSync(path)) {
      try {
        raw = parseYaml(readFileSync(path, "utf8"));
      } catch (e) {
        errors.push({ file, message: `YAML inválido: ${(e as Error).message}` });
      }
    }
    data[name] = loadList(file, raw, schema, errors);
  }
  return { data: data as CuratedData, errors };
}

/**
 * Los datos curados más los coleccionables importados (data/generated/collectibles.json, salida de
 * import-locations): para la integridad y la web son nodos de progreso como los demás.
 */
export function loadProgress(dir = CURATED_DIR, generatedDir = GENERATED_DIR): LoadResult<CuratedData> {
  const curated = loadCurated(dir);
  const file = "generated/collectibles.json";
  const path = join(generatedDir, "collectibles.json");
  const raw: unknown = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : [];
  const imported = loadList(file, raw, CollectibleSchema, curated.errors);
  curated.data.collectibles = [...curated.data.collectibles, ...imported];
  return curated;
}

/** Lee data/generated/*.json (salida de scripts/import-catalog.ts). */
export function loadGenerated(dir = GENERATED_DIR): LoadResult<GeneratedData> {
  const errors: LoadError[] = [];
  const data = {} as Record<GeneratedCollectionName, unknown[]>;
  for (const [name, schema] of Object.entries(GENERATED_COLLECTIONS) as [
    GeneratedCollectionName,
    z.ZodType,
  ][]) {
    const file = `generated/${name}.json`;
    const path = join(dir, `${name}.json`);
    let raw: unknown = [];
    if (existsSync(path)) {
      try {
        raw = JSON.parse(readFileSync(path, "utf8"));
      } catch (e) {
        errors.push({ file, message: `JSON inválido: ${(e as Error).message}` });
      }
    }
    data[name] = loadList(file, raw, schema, errors);
  }
  return { data: data as GeneratedData, errors };
}

/** Lee los datos del mapa (salida de import-locations.ts e import-map-tiles.ts). */
export function loadMap(dir = GENERATED_DIR): LoadResult<MapData> {
  const raw = Object.fromEntries(
    Object.entries(MAP_FILES).map(([key, file]) => {
      const path = join(dir, `${file}.json`);
      return [key, existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as unknown) : []];
    }),
  );
  const result = MapDataSchema.safeParse(raw);
  if (result.success) return { data: result.data, errors: [] };
  const errors = result.error.issues.map((i) => ({
    file: `generated/${MAP_FILES[i.path[0] as keyof MapData] ?? "mapa"}.json`,
    message: `${i.path.slice(1).join(".")}: ${i.message}`,
  }));
  return { data: { graces: [], bossMarkers: [], itemLocations: [], tiles: [] }, errors };
}
