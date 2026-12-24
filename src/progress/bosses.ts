/**
 * Lista de bosses agrupada por región y zona, con filtros. Funciones puras para poder testearlas.
 */
import type { Boss, Language, Localized, ProgressNode, Region, Zone } from "../model";
import { localize } from "../i18n/translate";

export const BOSS_SCOPES = ["all", "mandatory", "remembrance"] as const;
export type BossScope = (typeof BOSS_SCOPES)[number];

export interface BossFilters {
  q: string;
  scope: BossScope;
  hideDefeated: boolean;
}

export const DEFAULT_BOSS_FILTERS: BossFilters = { q: "", scope: "all", hideDefeated: false };

export interface ZoneGroup {
  /** Undefined si el boss apunta a una zona que no existe (no debería pasar: lo impide la validación). */
  zone: Zone | undefined;
  bosses: Boss[];
}

export interface RegionGroup {
  region: Region | undefined;
  zones: ZoneGroup[];
}

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export function isBoss(node: ProgressNode): node is Boss {
  return node.kind === "boss";
}

export function matchesBoss(
  boss: Boss,
  f: BossFilters,
  completed: ReadonlySet<string>,
  language: Language,
  hidden = false,
) {
  if (f.q) {
    // Un boss oculto por el modo sin spoilers no se puede encontrar por su nombre (ni por su id).
    if (hidden) return false;
    const haystack = normalize(`${localize(boss.name, language)} ${boss.name.en} ${boss.id}`);
    if (!haystack.includes(normalize(f.q))) return false;
  }
  if (f.scope === "mandatory" && !boss.mandatory) return false;
  if (f.scope === "remembrance" && !boss.remembrance) return false;
  if (f.hideDefeated && completed.has(boss.id)) return false;
  return true;
}

/**
 * Agrupa los bosses que pasan los filtros: regiones en su orden del mapa, zonas por nivel recomendado
 * y bosses por nivel recomendado y nombre. Las regiones y zonas sin bosses no aparecen.
 */
export function groupBosses(
  nodes: ProgressNode[],
  regions: Region[],
  f: BossFilters,
  completed: ReadonlySet<string>,
  language: Language,
  isHidden: (id: string) => boolean = () => false,
): RegionGroup[] {
  const zones = new Map(nodes.filter((n): n is Zone => n.kind === "zone").map((z) => [z.id, z]));
  const regionById = new Map(regions.map((r) => [r.id, r]));
  const name = (l: Localized) => localize(l, language);
  const byLevelThenName = (a: { recommendedLevel: [number, number]; name: Localized }, b: typeof a) =>
    a.recommendedLevel[0] - b.recommendedLevel[0] || name(a.name).localeCompare(name(b.name), language);

  const byRegion = new Map<string, Map<string, Boss[]>>();
  for (const boss of nodes.filter(isBoss)) {
    if (!matchesBoss(boss, f, completed, language, isHidden(boss.id))) continue;
    const zone = zones.get(boss.zone ?? "");
    const regionId = boss.region ?? zone?.region ?? "";
    const zoneMap = byRegion.get(regionId) ?? new Map<string, Boss[]>();
    zoneMap.set(boss.zone ?? "", [...(zoneMap.get(boss.zone ?? "") ?? []), boss]);
    byRegion.set(regionId, zoneMap);
  }

  return [...byRegion.entries()]
    .map(([regionId, zoneMap]) => ({
      region: regionById.get(regionId),
      zones: [...zoneMap.entries()]
        .map(([zoneId, bosses]) => ({ zone: zones.get(zoneId), bosses: bosses.sort(byLevelThenName) }))
        .sort((a, b) => (a.zone && b.zone ? byLevelThenName(a.zone, b.zone) : a.zone ? -1 : 1)),
    }))
    .sort((a, b) => (a.region?.order ?? 999) - (b.region?.order ?? 999));
}

/** Cuántos bosses hay en total y cuántos están marcados como derrotados. */
export function bossProgress(nodes: ProgressNode[], completed: ReadonlySet<string>) {
  const bosses = nodes.filter(isBoss);
  return { total: bosses.length, defeated: bosses.filter((b) => completed.has(b.id)).length };
}
