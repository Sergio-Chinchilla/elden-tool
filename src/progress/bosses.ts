/**
 * Lista de bosses agrupada por región y zona, con filtros. Funciones puras para poder testearlas.
 */
import type { NodeStatus, Progress } from "../engine";
import type { Boss, Language, Localized, ProgressNode, Region, Zone } from "../model";
import { localize } from "../i18n/translate";
import { countIds, regionOf, type GroupCount } from "./groups";

export const BOSS_SCOPES = ["all", "mandatory", "remembrance"] as const;
export type BossScope = (typeof BOSS_SCOPES)[number];

/** `pending`: todo lo que no está derrotado. */
export const BOSS_STATUSES = ["all", "available", "locked", "lost", "completed", "pending"] as const;
export type BossStatus = (typeof BOSS_STATUSES)[number];

export const MAX_LEVEL = 713;

export interface BossFilters {
  q: string;
  scope: BossScope;
  /** Id de región; "" = todas. */
  region: string;
  /** Nivel pedido; undefined = sin límite. */
  min: number | undefined;
  max: number | undefined;
  status: BossStatus;
}

export const DEFAULT_BOSS_FILTERS: BossFilters = {
  q: "",
  scope: "all",
  region: "",
  min: undefined,
  max: undefined,
  status: "all",
};

const oneOf = <T extends string>(values: readonly T[], value: string | null, fallback: T): T =>
  values.find((v) => v === value) ?? fallback;

const level = (text: string | null) => {
  const n = Math.round(Number(text ?? ""));
  return n >= 1 ? Math.min(MAX_LEVEL, n) : undefined;
};

/** Lee los filtros de la URL (?q=…&scope=mandatory&region=limgrave&min=20&max=40&status=available). */
export function parseBossFilters(params: URLSearchParams): BossFilters {
  // Las URL antiguas traían hideDefeated=1: ahora es el estado «pendientes».
  const old = params.get("hideDefeated") === "1" ? "pending" : "all";
  return {
    q: params.get("q") ?? "",
    scope: oneOf(BOSS_SCOPES, params.get("scope"), "all"),
    region: params.get("region") ?? "",
    min: level(params.get("min")),
    max: level(params.get("max")),
    status: oneOf<BossStatus>(BOSS_STATUSES, params.get("status"), old),
  };
}

/** Solo escribe lo que no es el valor por defecto. */
export function bossFiltersToParams(f: BossFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.scope !== "all") p.set("scope", f.scope);
  if (f.region) p.set("region", f.region);
  if (f.min !== undefined) p.set("min", String(f.min));
  if (f.max !== undefined) p.set("max", String(f.max));
  if (f.status !== "all") p.set("status", f.status);
  return p;
}

export interface ZoneGroup {
  /** Undefined si el boss apunta a una zona que no existe (no debería pasar: lo impide la validación). */
  zone: Zone | undefined;
  bosses: Boss[];
}

export interface RegionGroup {
  region: Region | undefined;
  zones: ZoneGroup[];
  /** Recuento de la región entera, sin filtros. */
  count: GroupCount;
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
  status: NodeStatus,
  regionId: string,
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
  if (f.region && regionId !== f.region) return false;
  // El rango del boss tiene que cruzarse con el pedido.
  const [low, high] = boss.recommendedLevel;
  if (f.min !== undefined && high < f.min) return false;
  if (f.max !== undefined && low > f.max) return false;
  if (f.status === "pending") return status !== "completed";
  return f.status === "all" || status === f.status;
}

/** Una región se oculta si todas sus zonas y bosses están ocultos. */
export function isRegionHidden(
  regionId: string,
  nodes: readonly ProgressNode[],
  isHidden: (id: string) => boolean,
): boolean {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const inside = nodes.filter(
    (n) => (n.kind === "zone" || n.kind === "boss") && regionOf(n, byId) === regionId,
  );
  return inside.length > 0 && inside.every((n) => isHidden(n.id));
}

/**
 * Agrupa los bosses que pasan los filtros: regiones en su orden del mapa, zonas por nivel recomendado
 * y bosses por nivel recomendado y nombre. Las regiones y zonas sin bosses no aparecen.
 */
export function groupBosses(
  nodes: ProgressNode[],
  regions: Region[],
  f: BossFilters,
  progress: Progress,
  language: Language,
  isHidden: (id: string) => boolean = () => false,
): RegionGroup[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const zones = new Map(nodes.filter((n): n is Zone => n.kind === "zone").map((z) => [z.id, z]));
  const regionById = new Map(regions.map((r) => [r.id, r]));
  const name = (l: Localized) => localize(l, language);
  const byLevelThenName = (a: { recommendedLevel: [number, number]; name: Localized }, b: typeof a) =>
    a.recommendedLevel[0] - b.recommendedLevel[0] || name(a.name).localeCompare(name(b.name), language);

  const byRegion = new Map<string, { all: string[]; zones: Map<string, Boss[]> }>();
  for (const boss of nodes.filter(isBoss)) {
    const regionId = regionOf(boss, byId) ?? "";
    const group = byRegion.get(regionId) ?? { all: [], zones: new Map<string, Boss[]>() };
    byRegion.set(regionId, group);
    group.all.push(boss.id);
    const status = progress.nodes.get(boss.id)?.status ?? "available";
    if (!matchesBoss(boss, f, status, regionId, language, isHidden(boss.id))) continue;
    group.zones.set(boss.zone ?? "", [...(group.zones.get(boss.zone ?? "") ?? []), boss]);
  }

  return [...byRegion.entries()]
    .filter(([, group]) => group.zones.size > 0)
    .map(([regionId, group]) => ({
      region: regionById.get(regionId),
      count: countIds(group.all, progress),
      zones: [...group.zones.entries()]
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
