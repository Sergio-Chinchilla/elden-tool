/**
 * Cenizas de guerra: filtros de la lista y en qué armas se pueden poner.
 * Funciones puras (sin React) para poder testearlas.
 */
import { localizeName } from "../i18n/translate";
import { AFFINITIES, type Affinity, type CatalogItem, type Language } from "../model";
import { normalizeText } from "./filter";

export const isAsh = (item: CatalogItem) => item.category === "ash-of-war";

export interface AshFilters {
  q: string;
  /** "" = cualquier afinidad. */
  affinity: Affinity | "";
  /** "" = cualquier tipo de arma; si no, un `subtype` ("katana"…). */
  type: string;
}

/** Filtros de la lista de cenizas, en la URL (?q=…&affinity=…&type=…). */
export function parseAshFilters(params: URLSearchParams): AshFilters {
  const affinity = params.get("affinity") ?? "";
  const type = params.get("type") ?? "";
  return {
    q: params.get("q") ?? "",
    affinity: (AFFINITIES as readonly string[]).includes(affinity) ? (affinity as Affinity) : "",
    type: /^[a-z-]+$/.test(type) ? type : "",
  };
}

/** Cenizas que cumplen los filtros, ordenadas por nombre en el idioma actual. */
export function filterAshes(items: CatalogItem[], f: AshFilters, language: Language): CatalogItem[] {
  const needle = normalizeText(f.q);
  const name = (i: CatalogItem) => localizeName(i.name, language);
  return items
    .filter(isAsh)
    .filter((i) => !f.affinity || i.affinity === f.affinity)
    .filter((i) => !f.type || i.mountsOn?.includes(f.type))
    .filter((i) => !needle || normalizeText(`${name(i)} ${i.name.en} ${i.id}`).includes(needle))
    .sort((a, b) => name(a).localeCompare(name(b), language));
}

/** ¿Se puede poner esta ceniza en esta arma? */
export function canMount(weapon: CatalogItem, ash: CatalogItem): boolean {
  return Boolean(weapon.takesAsh && weapon.subtype && ash.mountsOn?.includes(weapon.subtype));
}

/** Cenizas compatibles con un arma, ordenadas por nombre. */
export function ashesFor(weapon: CatalogItem, items: CatalogItem[], language: Language): CatalogItem[] {
  return filterAshes(items, { q: "", affinity: "", type: "" }, language).filter((a) => canMount(weapon, a));
}
