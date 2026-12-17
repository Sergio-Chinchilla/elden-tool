/**
 * Índice del catálogo para el editor visual: un id y una etiqueta legible por objeto.
 * El editor lo usa para el desplegable «Objeto» de las etiquetas de builds (item-extras),
 * porque un desplegable de Sveltia solo puede leer un fichero y el catálogo está en cuatro.
 */
import type { GeneratedItem, ItemCategory } from "../../src/model";

export interface CatalogIndexEntry {
  id: string;
  /** "Bastón de cristal · Crystal Staff (catalizador)". */
  label: string;
}

const CATEGORY_LABELS: Partial<Record<ItemCategory, string>> = {
  weapon: "arma",
  catalyst: "catalizador",
  shield: "escudo",
  sorcery: "hechizo",
  incantation: "encantamiento",
};

export function buildCatalogIndex(items: GeneratedItem[]): CatalogIndexEntry[] {
  return items
    .map((item) => {
      const names =
        item.name.es && item.name.es !== item.name.en ? `${item.name.es} · ${item.name.en}` : item.name.en;
      const category = CATEGORY_LABELS[item.category] ?? item.category;
      const dlc = item.dlc === "sote" ? ", DLC" : "";
      return { id: item.id, label: `${names} (${category}${dlc})` };
    })
    .sort((a, b) => a.label.localeCompare(b.label, "es"));
}
