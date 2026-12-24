/** Lo que comparten los tests: textos, datos publicados y partida de partida. */
import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import ca from "../data/i18n/ca.json" with { type: "json" };
import { SAVE_SCHEMA_VERSION, type CatalogItem, type ProgressNode, type SaveFile } from "../src/model";
import { STORAGE_KEY, createEmptySave } from "../src/storage/save";

export { ca };

/** Texto de la interfaz en catalán con sus huecos rellenos. */
export function t(key: keyof typeof ca, params: Record<string, string | number> = {}): string {
  return ca[key].replace(/\{(\w+)\}/g, (hole, name: string) => String(params[name] ?? hole));
}

const published = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(`../public/data/${file}`, import.meta.url), "utf8"));

/** Una colección de public/data, la misma que sirve la web. */
function collection<T>(name: string): T[] {
  const manifest = published("manifest.json") as { files: Record<string, string> };
  return published(manifest.files[name]!) as T[];
}

type Named = { id: string; name: { ca?: string; es?: string; en: string } };

/** Nombre como lo enseña la web en catalán: el juego no lo traduce, así que suele ser el español. */
export function nameOf(record: Named): string {
  return record.name.ca ?? record.name.es ?? record.name.en;
}

export function find(name: "nodes" | "items" | "endings", id: string): Named {
  const record = collection<Named>(name).find((r) => r.id === id);
  if (!record) throw new Error(`No existe "${id}" en ${name}`);
  return record;
}

export const items = () => collection<CatalogItem>("items");
export const nodes = () => collection<ProgressNode>("nodes");
export const name = (id: string) => nameOf(find("nodes", id));

export interface Seed {
  completed?: string[];
  spoilerMode?: boolean;
  build?: Partial<SaveFile["build"]>;
}

/** Partida vacía con los cambios pedidos. Sin spoilers desactivado salvo que se diga. */
export function save({ completed = [], spoilerMode = false, build = {} }: Seed = {}): SaveFile {
  const empty = createEmptySave("e2e");
  return {
    ...empty,
    schemaVersion: SAVE_SCHEMA_VERSION,
    completed,
    build: { ...empty.build, ...build },
    settings: { ...empty.settings, spoilerMode },
  };
}

/** Deja la partida en localStorage antes de cargar la web; solo una vez, para que recargar no la pise. */
export async function seed(page: Page, value: object = save()) {
  await page.addInitScript(
    ([key, text]) => {
      if (sessionStorage.getItem("e2e-seeded")) return;
      sessionStorage.setItem("e2e-seeded", "1");
      localStorage.setItem(key!, text!);
    },
    [STORAGE_KEY, JSON.stringify(value)],
  );
}

/**
 * La partida guardada ahora mismo en el navegador. La web guarda un momento después de cada cambio (y no
 * al cargar), así que tras cambiar algo hay que mirarla con `expect.poll`.
 */
export function stored(page: Page): Promise<Partial<SaveFile>> {
  return page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? "{}") as Partial<SaveFile>,
    STORAGE_KEY,
  );
}

/** Errores de consola y excepciones de la página, según van saliendo. */
export function consoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}
