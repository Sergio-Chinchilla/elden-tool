/**
 * Filtros y orden del catálogo. Funciones puras (sin React) para poder testearlas.
 * Los filtros viven en la URL (?q=…&stat=int…) para poder compartir una búsqueda.
 */
import {
  AFFINITIES,
  DamageTypeSchema,
  StatSchema,
  StatusEffectSchema,
  type CatalogItem,
  type DamageType,
  type Grade,
  type Language,
  type Stat,
  type StatusEffect,
} from "../model";
import { localizeName } from "../i18n/translate";

export const CATEGORY_FILTERS = ["all", "weapon", "catalyst", "shield"] as const;
export type CategoryFilter = (typeof CATEGORY_FILTERS)[number];

export const UPGRADE_FILTERS = ["all", "smithing", "somber", "none"] as const;
export type UpgradeFilter = (typeof UPGRADE_FILTERS)[number];

export const DLC_FILTERS = ["all", "base", "sote"] as const;
export type DlcFilter = (typeof DLC_FILTERS)[number];

export const SORTS = ["name", "damage", "requirements"] as const;
export type Sort = (typeof SORTS)[number];

/** Atributos que pueden pedir y escalar las armas (vigor, mente y resistencia no). */
export const WEAPON_STATS = ["str", "dex", "int", "fai", "arc"] as const satisfies readonly Stat[];

/** De mejor a peor. */
const GRADE_ORDER: readonly Grade[] = ["S", "A", "B", "C", "D", "E"];

export interface CatalogFilters {
  /** Texto libre: busca en el nombre (idioma actual e inglés) y en el id. */
  q: string;
  category: CategoryFilter;
  /** "" = cualquier tipo; si no, un subtipo ("katana"…). */
  subtype: string;
  /** "" = sin filtro de escalado. */
  stat: Stat | "";
  /** Letra mínima de escalado en `stat`. */
  minGrade: Grade;
  /** Si es true, basta con que alguna afinidad alcance la letra mínima. */
  anyAffinity: boolean;
  damage: DamageType | "";
  status: StatusEffect | "";
  upgrade: UpgradeFilter;
  /** Solo armas que admiten cenizas de guerra (cambiar afinidad). */
  infusable: boolean;
  dlc: DlcFilter;
  sort: Sort;
}

export const DEFAULT_FILTERS: CatalogFilters = {
  q: "",
  category: "all",
  subtype: "",
  stat: "",
  minGrade: "E",
  anyAffinity: false,
  damage: "",
  status: "",
  upgrade: "all",
  infusable: false,
  dlc: "all",
  sort: "name",
};

function oneOf<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

/** Lee los filtros de la URL. Cualquier valor desconocido vuelve al valor por defecto. */
export function parseFilters(params: URLSearchParams): CatalogFilters {
  const d = DEFAULT_FILTERS;
  const stat = oneOf(params.get("stat"), StatSchema.options, "") as Stat | "";
  return {
    q: params.get("q") ?? d.q,
    category: oneOf(params.get("category"), CATEGORY_FILTERS, d.category),
    subtype: /^[a-z-]+$/.test(params.get("subtype") ?? "") ? (params.get("subtype") ?? "") : d.subtype,
    stat,
    // Sin atributo, la letra y «cualquier afinidad» vuelven a su valor por defecto (y salen de la URL).
    minGrade: stat ? oneOf(params.get("minGrade"), GRADE_ORDER, d.minGrade) : d.minGrade,
    anyAffinity: stat !== "" && params.get("anyAffinity") === "1",
    damage: oneOf(params.get("damage"), DamageTypeSchema.options, "") as DamageType | "",
    status: oneOf(params.get("status"), StatusEffectSchema.options, "") as StatusEffect | "",
    upgrade: oneOf(params.get("upgrade"), UPGRADE_FILTERS, d.upgrade),
    infusable: params.get("infusable") === "1",
    dlc: oneOf(params.get("dlc"), DLC_FILTERS, d.dlc),
    sort: oneOf(params.get("sort"), SORTS, d.sort),
  };
}

/** Escribe en la URL solo los filtros que no tienen el valor por defecto. */
export function filtersToParams(filters: CatalogFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters) as [
    keyof CatalogFilters,
    CatalogFilters[keyof CatalogFilters],
  ][]) {
    if (value === DEFAULT_FILTERS[key]) continue;
    // Sin atributo, la letra mínima y «cualquier afinidad» no significan nada: no se guardan.
    if (!filters.stat && (key === "minGrade" || key === "anyAffinity")) continue;
    params.set(key, typeof value === "boolean" ? "1" : String(value));
  }
  return params;
}

/** Filtros de la sección plegable «Más filtros» (todos salvo texto, categoría y tipo). */
const ADVANCED_KEYS = ["stat", "damage", "status", "upgrade", "infusable", "dlc", "sort"] as const;

/** Cuántos filtros avanzados están activos (para el resumen de la sección plegable). */
export function countAdvancedFilters(f: CatalogFilters): number {
  return ADVANCED_KEYS.filter((k) => f[k] !== DEFAULT_FILTERS[k]).length;
}

/** Minúsculas y sin acentos, para buscar "epee" y encontrar "Épée". */
export function normalizeText(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/** true si `grade` es igual o mejor que `min` (S > A > B > C > D > E). */
export function gradeAtLeast(grade: Grade | undefined, min: Grade): boolean {
  if (!grade || grade === "-") return false;
  return GRADE_ORDER.indexOf(grade) <= GRADE_ORDER.indexOf(min);
}

/** Suma del daño base a +0 de todos los tipos. */
export function totalDamage(item: CatalogItem): number {
  return Object.values(item.baseDamage ?? {}).reduce((sum, v) => sum + v, 0);
}

/** Suma de los requisitos de atributos. */
export function totalRequirements(item: CatalogItem): number {
  return Object.values(item.requirements).reduce((sum, v) => sum + v, 0);
}

function matchesScaling(item: CatalogItem, stat: Stat, min: Grade, anyAffinity: boolean): boolean {
  if (gradeAtLeast(item.scaling?.[stat], min)) return true;
  if (!anyAffinity) return false;
  return AFFINITIES.some((a) => gradeAtLeast(item.scalingByAffinity?.[a]?.[stat], min));
}

export function matchesFilters(item: CatalogItem, f: CatalogFilters, language: Language): boolean {
  if (f.q) {
    const needle = normalizeText(f.q);
    const haystack = normalizeText(`${localizeName(item.name, language)} ${item.name.en} ${item.id}`);
    if (!haystack.includes(needle)) return false;
  }
  if (f.category !== "all" && item.category !== f.category) return false;
  if (f.subtype && item.subtype !== f.subtype) return false;
  if (f.stat && !matchesScaling(item, f.stat, f.minGrade, f.anyAffinity)) return false;
  if (f.damage && !((item.baseDamage?.[f.damage] ?? 0) > 0)) return false;
  if (f.status && !((item.statusBuildup?.[f.status] ?? 0) > 0)) return false;
  if (f.upgrade === "none" && item.upgrade) return false;
  if ((f.upgrade === "smithing" || f.upgrade === "somber") && item.upgrade !== f.upgrade) return false;
  if (f.infusable && !item.canInfuse) return false;
  if (f.dlc !== "all" && item.dlc !== f.dlc) return false;
  return true;
}

/** Filtra y ordena. Empates: por nombre en el idioma actual. */
export function applyFilters(items: CatalogItem[], f: CatalogFilters, language: Language): CatalogItem[] {
  const name = (i: CatalogItem) => localizeName(i.name, language);
  const byName = (a: CatalogItem, b: CatalogItem) => name(a).localeCompare(name(b), language);
  const compare: Record<Sort, (a: CatalogItem, b: CatalogItem) => number> = {
    name: byName,
    damage: (a, b) => totalDamage(b) - totalDamage(a) || byName(a, b),
    requirements: (a, b) => totalRequirements(a) - totalRequirements(b) || byName(a, b),
  };
  return items.filter((i) => matchesFilters(i, f, language)).sort(compare[f.sort]);
}

/** Subtipos presentes en los datos, para el desplegable (ordenados por id). */
export function subtypesOf(items: CatalogItem[]): string[] {
  return [...new Set(items.map((i) => i.subtype).filter((s): s is string => Boolean(s)))].sort();
}
