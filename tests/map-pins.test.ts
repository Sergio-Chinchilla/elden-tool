import { describe, expect, it } from "vitest";
import { describePlace } from "../src/map/directions";
import {
  DEFAULT_MAP_FILTERS,
  buildPins,
  countByMap,
  mapFiltersToParams,
  matchesPin,
  parseMapFilters,
} from "../src/map/pins";
import type { Boss, CatalogItem, ItemPlace, MapData } from "../src/model";

const place = (extra: Partial<ItemPlace> = {}): ItemPlace => ({
  map: "surface",
  x: 10,
  y: 20,
  source: "pickup",
  grace: "grace-1",
  distance: 123,
  direction: "ne",
  ...extra,
});
const data: MapData = {
  graces: [{ id: "grace-1", name: { en: "Church" }, dlc: "base", map: "surface", x: 0, y: 0 }],
  bossMarkers: [
    { id: "boss-1", name: { en: "Margit" }, dlc: "base", map: "surface", x: 1, y: 1 },
    { id: "boss-2", name: { en: "Astel" }, dlc: "base", map: "underground", x: 1, y: 1 },
  ],
  itemLocations: [{ id: "claymore", places: [place(), place({ source: "drop", chance: 0.04 })] }],
  tiles: [],
};
const items = [
  { id: "claymore", category: "weapon", name: { en: "Claymore", es: "Espadón" } },
] as unknown as CatalogItem[];
const bosses = [
  { id: "margit", marker: "boss-1", name: { en: "Margit", es: "Margit" } },
] as unknown as Boss[];
const pins = buildPins(data, items, bosses, new Set(["margit"]));

describe("buildPins", () => {
  it("un punto por gracia, boss y sitio de cada objeto", () => {
    expect(pins.map((p) => p.key)).toEqual(["grace-1", "boss-1", "boss-2", "claymore:0", "claymore:1"]);
  });
  it("el boss curado aporta su id y si está derrotado; los demás no se pueden marcar", () => {
    expect(pins[1]).toMatchObject({ id: "margit", defeated: true });
    expect(pins[2]!.defeated).toBeUndefined();
  });
});

describe("filtros", () => {
  const visible = (change: object) =>
    pins.filter((p) => matchesPin(p, { ...DEFAULT_MAP_FILTERS, ...change })).map((p) => p.key);
  it("capas, botín, bosses derrotados y búsqueda sin acentos", () => {
    expect(visible({ layers: ["weapon"] })).toEqual(["claymore:0"]);
    expect(visible({ layers: ["weapon"], drops: true })).toEqual(["claymore:0", "claymore:1"]);
    expect(visible({ layers: ["boss"], hideDefeated: true })).toEqual(["boss-2"]);
    expect(visible({ q: "espadon" })).toEqual(["claymore:0"]);
  });
  it("cuenta por mapa", () => {
    expect(countByMap(pins, { ...DEFAULT_MAP_FILTERS, layers: ["boss"] })).toEqual({
      surface: 1,
      underground: 1,
      shadow: 0,
    });
  });
  it("van y vuelven de la URL, también sin ninguna capa", () => {
    const f = { map: "shadow", layers: [], q: "a", drops: true, hideDefeated: true } as const;
    expect(parseMapFilters(mapFiltersToParams({ ...f, layers: [] }))).toEqual(f);
    expect(mapFiltersToParams(DEFAULT_MAP_FILTERS).toString()).toBe("");
  });
});

describe("describePlace", () => {
  const texts = { graceName: "Church", directionName: "al noreste" };
  it("gracia, distancia redondeada y cómo se consigue", () => {
    expect(describePlace(place(), texts)).toEqual([
      { key: "place.start", params: { grace: "Church" } },
      { key: "place.walk", params: { distance: 120, direction: "al noreste" } },
      { key: "place.pickup", params: {} },
    ]);
  });
  it("al lado de la gracia no da rumbo; avisa si es un interior o aproximado", () => {
    const keys = describePlace(place({ distance: 5, indoors: true, approx: true }), texts).map((s) => s.key);
    expect(keys).toEqual(["place.start", "place.nextTo", "place.indoors", "place.pickup", "place.approx"]);
  });
  it("probabilidad en tanto por ciento", () => {
    const steps = describePlace(place({ source: "drop", chance: 0.025 }), texts);
    expect(steps.at(-1)).toEqual({ key: "place.drop", params: { chance: 2.5 } });
  });
});
