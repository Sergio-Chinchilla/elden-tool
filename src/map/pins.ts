/**
 * Qué puntos se ven en el mapa según los filtros. Funciones puras, sin React ni Leaflet.
 */
import type {
  Boss,
  CatalogItem,
  Collectible,
  ItemName,
  ItemPlace,
  MapData,
  MapId,
  PlaceSource,
} from "../model";
import { MAP_IDS } from "../model";

/** Capas que se pueden encender y apagar. */
export const LAYERS = ["weapon", "shield", "catalyst", "spell", "ash", "upgrade", "boss", "grace"] as const;
export type Layer = (typeof LAYERS)[number];

export interface MapFilters {
  map: MapId;
  layers: Layer[];
  q: string;
  /** Incluir lo que sueltan enemigos al azar. */
  drops: boolean;
  /** Ocultar los bosses ya derrotados. */
  hideDefeated: boolean;
}

export const DEFAULT_MAP_FILTERS: MapFilters = {
  map: "surface",
  layers: ["weapon", "boss", "grace"],
  q: "",
  drops: false,
  hideDefeated: false,
};

export interface Pin {
  /** Único en el mapa: sirve de `key` y para seleccionarlo. */
  key: string;
  layer: Layer;
  /** Id del objeto, del boss curado (o su marcador) o de la gracia. */
  id: string;
  name: ItemName;
  map: MapId;
  x: number;
  y: number;
  place?: ItemPlace;
  source?: PlaceSource;
  defeated?: boolean;
  /** Semillas y lágrimas: ya recogida. */
  collected?: boolean;
  /** Oculto por el modo sin spoilers: id que hay que revelar para ver el nombre. */
  hidden?: string;
}

/** Cambia por «???» el nombre de los pines de progreso ocultos. `spoilerOf` dice qué id los oculta. */
export function maskPins(pins: Pin[], spoilerOf: (pin: Pin) => string | undefined): Pin[] {
  return pins.map((pin) => {
    // Las gracias también: algunas se llaman como el boss que tienen al lado.
    const progress = pin.layer === "boss" || pin.layer === "grace" || pin.layer === "upgrade";
    const hidden = progress ? spoilerOf(pin) : undefined;
    return hidden ? { ...pin, name: { en: "???" }, hidden } : pin;
  });
}

export function layerOf(item: CatalogItem): Layer | undefined {
  switch (item.category) {
    case "weapon":
    case "shield":
    case "catalyst":
      return item.category;
    case "sorcery":
    case "incantation":
      return "spell";
    case "ash-of-war":
      return "ash";
    default:
      return undefined;
  }
}

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/** Todos los puntos de los tres mapas. Se calcula una vez por carga de datos (o al marcar un boss). */
export function buildPins(
  data: MapData,
  items: CatalogItem[],
  bosses: Boss[],
  completed: ReadonlySet<string>,
  collectibles: Collectible[] = [],
): Pin[] {
  const itemById = new Map(items.map((i) => [i.id, i]));
  const bossByMarker = new Map(bosses.filter((b) => b.marker).map((b) => [b.marker!, b]));
  const pins: Pin[] = [];
  for (const g of data.graces)
    pins.push({ key: g.id, layer: "grace", id: g.id, name: g.name, map: g.map, x: g.x, y: g.y });
  for (const m of data.bossMarkers) {
    const boss = bossByMarker.get(m.id);
    pins.push({
      key: m.id,
      layer: "boss",
      id: boss?.id ?? m.id,
      name: boss?.name ?? m.name,
      map: m.map,
      x: m.x,
      y: m.y,
      ...(boss ? { defeated: completed.has(boss.id) } : {}),
    });
  }
  for (const { id, name, place } of collectibles) {
    if (!place) continue;
    const { map, x, y, source } = place;
    const collected = completed.has(id);
    pins.push({ key: id, layer: "upgrade", id, name, map, x, y, place, source, collected });
  }
  for (const { id, places } of data.itemLocations) {
    const item = itemById.get(id);
    const layer = item && layerOf(item);
    if (!layer) continue;
    places.forEach((place, i) =>
      pins.push({
        key: `${id}:${i}`,
        layer,
        id,
        name: item.name,
        map: place.map,
        x: place.x,
        y: place.y,
        place,
        source: place.source,
      }),
    );
  }
  return pins;
}

/** Filtros sin contar el mapa elegido: sirve para saber cuántos resultados hay en los otros mapas. */
export function matchesPin(pin: Pin, f: MapFilters): boolean {
  if (!f.layers.includes(pin.layer)) return false;
  if (!f.drops && pin.source === "drop") return false;
  if (f.hideDefeated && (pin.defeated || pin.collected)) return false;
  if (f.q) {
    const q = normalize(f.q);
    // Lo oculto no se encuentra por su nombre ni por su id.
    const texts = pin.hidden ? [] : [pin.name.en, pin.name.es ?? "", pin.name.ca ?? "", pin.id];
    if (!texts.some((t) => normalize(t).includes(q))) return false;
  }
  return true;
}

/** Cuántos puntos que pasan los filtros hay en cada mapa. */
export function countByMap(pins: Pin[], f: MapFilters): Record<MapId, number> {
  const counts: Record<MapId, number> = { surface: 0, underground: 0, shadow: 0 };
  for (const pin of pins) if (matchesPin(pin, f)) counts[pin.map]++;
  return counts;
}

// --- Filtros ↔ URL -----------------------------------------------------------------------------

export function parseMapFilters(params: URLSearchParams): MapFilters {
  const map = params.get("map");
  const layers = params.get("layers");
  return {
    map: (MAP_IDS as readonly string[]).includes(map ?? "") ? (map as MapId) : DEFAULT_MAP_FILTERS.map,
    // "layers=" (vacío) es válido: todas las capas apagadas.
    layers:
      layers === null ? DEFAULT_MAP_FILTERS.layers : LAYERS.filter((l) => layers.split(",").includes(l)),
    q: params.get("q") ?? "",
    drops: params.get("drops") === "1",
    hideDefeated: params.get("hideDefeated") === "1",
  };
}

export function mapFiltersToParams(f: MapFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.map !== DEFAULT_MAP_FILTERS.map) p.set("map", f.map);
  const layers = LAYERS.filter((l) => f.layers.includes(l)).join(",");
  if (layers !== DEFAULT_MAP_FILTERS.layers.join(",")) p.set("layers", layers);
  if (f.q) p.set("q", f.q);
  if (f.drops) p.set("drops", "1");
  if (f.hideDefeated) p.set("hideDefeated", "1");
  return p;
}
