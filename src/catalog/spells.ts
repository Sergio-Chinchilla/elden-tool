/**
 * Hechizos (hechicerías y encantamientos) y su relación con los catalizadores que los potencian.
 * Funciones puras (sin React) para poder testearlas.
 */
import { localizeName } from "../i18n/translate";
import type { BoostedSpells, CatalogItem, Language } from "../model";
import { normalizeText } from "./filter";

export const SPELL_KINDS = ["all", "sorcery", "incantation"] as const;
export type SpellKind = (typeof SPELL_KINDS)[number];

export const isSpell = (item: CatalogItem) => item.category === "sorcery" || item.category === "incantation";

/** Filtros de la lista de hechizos, en la URL (?q=…&kind=…). */
export function parseSpellFilters(params: URLSearchParams): { q: string; kind: SpellKind } {
  const kind = params.get("kind");
  return {
    q: params.get("q") ?? "",
    kind: (SPELL_KINDS as readonly string[]).includes(kind ?? "") ? (kind as SpellKind) : "all",
  };
}

/** Hechizos que cumplen los filtros, ordenados por nombre en el idioma actual. */
export function filterSpells(
  items: CatalogItem[],
  { q, kind }: { q: string; kind: SpellKind },
  language: Language,
): CatalogItem[] {
  const needle = normalizeText(q);
  const name = (i: CatalogItem) => localizeName(i.name, language);
  return items
    .filter(isSpell)
    .filter((i) => kind === "all" || i.category === kind)
    .filter((i) => !needle || normalizeText(`${name(i)} ${i.name.en} ${i.id}`).includes(needle))
    .sort((a, b) => name(a).localeCompare(name(b), language));
}

/** Hechizos de una familia (p. ej. los que potencia el Sello del exterminador de dioses). */
export function spellsInGroup(items: CatalogItem[], group: BoostedSpells, language: Language): CatalogItem[] {
  return filterSpells(items, { q: "", kind: "all" }, language).filter((s) => s.groups?.includes(group));
}

/** Armas que potencian algún grupo del hechizo. */
export function boostersOf(spell: CatalogItem, items: CatalogItem[]): CatalogItem[] {
  return items.filter((w) => w.boosts?.some((g) => spell.groups?.includes(g)));
}
