/**
 * Índice del catálogo para el editor visual: un id y una etiqueta legible por objeto.
 * El editor lo usa para el desplegable «Objeto» de las etiquetas de builds (item-extras),
 * porque un desplegable de Sveltia solo puede leer un fichero y el catálogo está en cuatro.
 */
import type { GeneratedItem, ItemCategory, ItemName, MapData } from "../../src/model";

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
  "ash-of-war": "ceniza de guerra",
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

const bilingual = (name: ItemName) => (name.es && name.es !== name.en ? `${name.es} · ${name.en}` : name.en);

/** Índices del mapa para el editor: lugares de gracia y puntos de boss. */
export function buildMapIndexes(map: MapData) {
  const byLabel = (a: CatalogIndexEntry, b: CatalogIndexEntry) => a.label.localeCompare(b.label, "es");
  const graces = map.graces.map((g) => ({ id: g.id, label: bilingual(g.name) }));
  // Muchos bosses se repiten: la gracia más cercana dice cuál es cada uno.
  const bossMarkers = map.bossMarkers.map((m) => {
    const near = map.graces
      .filter((g) => g.map === m.map)
      .sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
    const place = near ? ` (cerca de ${near.name.es ?? near.name.en})` : "";
    return { id: m.id, label: bilingual(m.name) + place };
  });
  return { graces: graces.sort(byLabel), bossMarkers: bossMarkers.sort(byLabel) };
}
