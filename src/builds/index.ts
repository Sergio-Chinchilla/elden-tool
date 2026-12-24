/**
 * Calculadora de builds: requisitos mínimos, clase inicial sugerida, filtros por etiquetas
 * y compartir por URL. Código puro, sin React. El daño (AR) llega en la v1.x (DOCUMENTATION.md §5).
 */
import { z } from "zod";
import {
  AffinitySchema,
  IdSchema,
  STARTING_CLASSES,
  STATS,
  StartingClassSchema,
  type CatalogItem,
  type SavedBuild,
  type StartingClass,
  type Stat,
  type Tag,
} from "../model";

export type Stats = Record<Stat, number>;

/** Nivel y atributos iniciales de cada clase. Fuente: CharaInitParam (filas 3000–3009). */
export const CLASS_STATS: Record<StartingClass, { level: number; stats: Stats }> = {
  vagabond: { level: 9, stats: { vig: 15, min: 10, end: 11, str: 14, dex: 13, int: 9, fai: 9, arc: 7 } },
  warrior: { level: 8, stats: { vig: 11, min: 12, end: 11, str: 10, dex: 16, int: 10, fai: 8, arc: 9 } },
  hero: { level: 7, stats: { vig: 14, min: 9, end: 12, str: 16, dex: 9, int: 7, fai: 8, arc: 11 } },
  bandit: { level: 5, stats: { vig: 10, min: 11, end: 10, str: 9, dex: 13, int: 9, fai: 8, arc: 14 } },
  astrologer: { level: 6, stats: { vig: 9, min: 15, end: 9, str: 8, dex: 12, int: 16, fai: 7, arc: 9 } },
  prophet: { level: 7, stats: { vig: 10, min: 14, end: 8, str: 11, dex: 10, int: 7, fai: 16, arc: 10 } },
  confessor: { level: 10, stats: { vig: 10, min: 13, end: 10, str: 12, dex: 12, int: 9, fai: 14, arc: 9 } },
  samurai: { level: 9, stats: { vig: 12, min: 11, end: 13, str: 12, dex: 15, int: 9, fai: 8, arc: 8 } },
  prisoner: { level: 9, stats: { vig: 11, min: 12, end: 11, str: 11, dex: 14, int: 14, fai: 6, arc: 9 } },
  wretch: { level: 1, stats: { vig: 10, min: 10, end: 10, str: 10, dex: 10, int: 10, fai: 10, arc: 10 } },
};

/** Fuerza necesaria a dos manos: el juego cuenta floor(FUE × 1,5). */
export function twoHandedStrength(required: number): number {
  return Math.ceil(required / 1.5);
}

/** ¿Se beneficia de cogerla a dos manos? Las armas en pareja (`paired`) y los hechizos, no. */
export function canTwoHand(item: CatalogItem): boolean {
  return item.category !== "sorcery" && item.category !== "incantation" && !item.paired;
}

/** Requisitos de un objeto, a una o a dos manos. */
export function itemRequirements(item: CatalogItem, twoHanded: boolean): Partial<Stats> {
  const { str } = item.requirements;
  if (!twoHanded || !str || !canTwoHand(item)) return item.requirements;
  return { ...item.requirements, str: twoHandedStrength(str) };
}

/** Mínimos de la build: el mayor requisito de cada atributo entre todos los objetos. */
export function minimumStats(items: readonly CatalogItem[], twoHanded: boolean): Partial<Stats> {
  const result: Partial<Stats> = {};
  for (const item of items)
    for (const [stat, value] of Object.entries(itemRequirements(item, twoHanded)) as [Stat, number][])
      if (value > (result[stat] ?? 0)) result[stat] = value;
  return result;
}

export interface ClassResult {
  startingClass: StartingClass;
  /** Nivel al que se llega subiendo solo lo imprescindible. */
  level: number;
  /** Atributos finales con esa clase. */
  stats: Stats;
}

export function withClass(startingClass: StartingClass, minimum: Partial<Stats>): ClassResult {
  const base = CLASS_STATS[startingClass];
  const stats = { ...base.stats };
  let level = base.level;
  for (const stat of STATS) {
    const missing = (minimum[stat] ?? 0) - stats[stat];
    if (missing > 0) {
      stats[stat] += missing;
      level += missing;
    }
  }
  return { startingClass, level, stats };
}

/** Todas las clases, de la que llega con menos nivel a la que necesita más. */
export function rankClasses(minimum: Partial<Stats>): ClassResult[] {
  return STARTING_CLASSES.map((c) => withClass(c, minimum)).sort((a, b) => a.level - b.level);
}

/** Atributos de la partida que no llegan al mínimo. Los que el usuario no ha escrito no cuentan. */
export function missingStats(minimum: Partial<Stats>, current: Partial<Stats>): Partial<Stats> {
  const result: Partial<Stats> = {};
  for (const stat of STATS) {
    const have = current[stat];
    const need = minimum[stat] ?? 0;
    if (have !== undefined && have < need) result[stat] = need - have;
  }
  return result;
}

/** Huecos de memoria que ocupan los hechizos de la build. */
export function memorySlots(items: readonly CatalogItem[]): number {
  return items.reduce((sum, i) => sum + (i.slots ?? 0), 0);
}

/** Etiquetas: basta una de cada tipo (O) y se exigen todos los tipos elegidos (Y). */
export function matchesTags(item: CatalogItem, selected: readonly Tag[]): boolean {
  const byKind = new Map<string, string[]>();
  for (const tag of selected) byKind.set(tag.kind, [...(byKind.get(tag.kind) ?? []), tag.id]);
  return [...byKind.values()].every((ids) => ids.some((id) => item.tags.includes(id)));
}

// --- Compartir por URL -------------------------------------------------------------------------

export const EMPTY_BUILD: SavedBuild = { name: "", items: [], affinities: {}, ashes: {}, twoHanded: false };

/** Claves cortas para que el enlace no sea larguísimo. */
const SharedBuildSchema = z.object({
  v: z.literal(1),
  n: z.string().max(60).catch(""),
  i: z.array(IdSchema).max(60),
  a: z.record(IdSchema, AffinitySchema).catch({}),
  t: z.boolean().catch(false),
  /** Cenizas de guerra (arma → ceniza). Los enlaces antiguos no la llevan. */
  s: z.record(IdSchema, IdSchema).catch({}),
  c: StartingClassSchema.optional().catch(undefined),
});

export function encodeBuild(build: SavedBuild): string {
  const shared: Omit<z.infer<typeof SharedBuildSchema>, "s"> & { s?: SavedBuild["ashes"] } = {
    v: 1,
    n: build.name,
    i: build.items,
    a: build.affinities,
    t: build.twoHanded,
    ...(Object.keys(build.ashes).length > 0 ? { s: build.ashes } : {}),
    ...(build.startingClass ? { c: build.startingClass } : {}),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(shared));
  const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join("");
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Lee un enlace. Devuelve null si no es válido; descarta los objetos que ya no existen. */
export function decodeBuild(text: string, knownIds: ReadonlySet<string>): SavedBuild | null {
  try {
    const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    const json = new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
    const shared = SharedBuildSchema.parse(JSON.parse(json));
    const items = [...new Set(shared.i)].filter((id) => knownIds.has(id));
    return {
      name: shared.n,
      items,
      affinities: Object.fromEntries(Object.entries(shared.a).filter(([id]) => items.includes(id))),
      ashes: Object.fromEntries(
        Object.entries(shared.s).filter(([weapon, ash]) => items.includes(weapon) && knownIds.has(ash)),
      ),
      twoHanded: shared.t,
      ...(shared.c ? { startingClass: shared.c } : {}),
    };
  } catch {
    return null;
  }
}
