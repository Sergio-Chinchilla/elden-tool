/**
 * Dónde está cada cosa: gracias, bosses y objetos del catálogo, en píxeles del mapa.
 * Funciones puras: reciben los datos ya leídos (scripts/import-locations.ts los descarga).
 *
 * Coordenadas del juego → píxel del mapa (10496 × 10496, 1 píxel = 1 metro):
 *   - Mundo abierto (m60 base, m61 DLC): cuadrícula de 256 m con origen abajo a la izquierda.
 *   - Mazmorras y castillos: coordenadas propias que se trasladan con WorldMapLegacyConvParam.
 */
import type {
  BossMarker,
  Direction,
  GeneratedItem,
  Grace,
  ItemLocations,
  ItemName,
  ItemPlace,
  MapId,
  MapPosition,
  PlaceSource,
} from "../../src/model";
import { DIRECTIONS, MAP_SIZE } from "../../src/model";
import type { Fmg } from "./names";

// --- Lo que se usa de elden-ring-compass (packages/data/src/generated) ----------------------------

export interface RawPlacement {
  mapId: string;
  entityId: number;
  x: number;
  z: number;
  npcParamId: number | null;
  lotId: number;
  itemId: number;
  itemType: string;
  chance: number;
  source: string;
}
export interface RawMarker {
  mapId: string;
  category: string;
  displayName: string | null;
  entityId: number;
  x: number;
  z: number;
}
export interface RawGrace {
  flagId: number;
  name: string;
  bonfireEntityId: number;
  isDlc: boolean;
}
export interface RawBoss {
  defeatFlagId: number;
  name: string | null;
  mapId: string;
  x: number;
  z: number;
  isDlc: boolean;
}
export interface RawConv {
  srcMapId: string;
  master: string;
  srcX: number;
  srcZ: number;
  addX: number;
  addZ: number;
}

export interface LocationSources {
  placements: RawPlacement[];
  markers: RawMarker[];
  graces: RawGrace[];
  bosses: RawBoss[];
  conv: RawConv[];
  /** Filas de ItemLotParam_map / ItemLotParam_enemy, ShopLineupParam y NpcParam. */
  mapLots: Record<string, string>[];
  enemyLots: Record<string, string>[];
  shops: Record<string, string>[];
  npcs: Record<string, string>[];
  weaponNames: Fmg;
  goodsNames: Fmg;
  gemNames: Fmg;
  npcNames: { en: Fmg; es: Fmg };
  placeNames: { en: Fmg; es: Fmg };
}

/**
 * Lee la lista de un fichero generado de elden-ring-compass (TypeScript con un único `export const`).
 * No ejecuta el fichero: solo recorta el JSON que lleva dentro.
 */
export function parseCompassList<T>(source: string): T[] {
  const start = source.indexOf("[] =");
  if (start < 0) throw new Error("Formato inesperado: no hay ninguna lista exportada");
  const body = source.slice(start + 4).trim();
  const json = body.startsWith("JSON.parse(")
    ? (JSON.parse(body.slice(body.indexOf('"'), body.lastIndexOf('"') + 1)) as string)
    : body.slice(0, body.lastIndexOf("]") + 1).replace(/,\s*\]$/, "]");
  return JSON.parse(json) as T[];
}

// --- Proyección ------------------------------------------------------------------------------------

/** Desfase entre las coordenadas del mundo y la imagen del mapa (número entero de casillas de 256). */
const OFFSET_X = -7168;
const OFFSET_Y = 16640;
const MAP_BY_MASTER: Record<string, MapId | undefined> = {
  M00: "surface",
  M01: "underground",
  M10: "shadow",
};

/** "m10_00_00_00" → "m10_00_00"; undefined si es mundo abierto. */
export function dungeonOf(mapId: string): string | undefined {
  return /^m6[01]_/.test(mapId) ? undefined : /^m\d\d_\d\d_\d\d/.exec(mapId)?.[0];
}

export type Project = (mapId: string, x: number, z: number) => MapPosition | undefined;

export function createProject(conv: RawConv[]): Project {
  const byDungeon = new Map<string, RawConv[]>();
  for (const c of conv) byDungeon.set(c.srcMapId, [...(byDungeon.get(c.srcMapId) ?? []), c]);

  const toPixel = (map: MapId | undefined, worldX: number, worldZ: number): MapPosition | undefined => {
    const x = Math.round(worldX + OFFSET_X);
    const y = Math.round(OFFSET_Y - worldZ);
    if (!map || x < 0 || y < 0 || x > MAP_SIZE || y > MAP_SIZE) return undefined;
    return { map, x, y };
  };

  return (mapId, x, z) => {
    // El último dígito es el tamaño de la casilla: 0 = 256 m, 1 = 512 m, 2 = 1024 m.
    const open = /^m(60|61)_(\d+)_(\d+)_\d([012])$/.exec(mapId);
    if (open) {
      const size = 256 * 2 ** Number(open[4]);
      return toPixel(
        open[1] === "60" ? "surface" : "shadow",
        Number(open[2]) * size + size / 2 + x,
        Number(open[3]) * size + size / 2 + z,
      );
    }
    // Mazmorra: se aplica el traslado del punto de referencia más cercano.
    let best: RawConv | undefined;
    let bestDistance = Infinity;
    for (const c of byDungeon.get(dungeonOf(mapId) ?? "") ?? []) {
      const d = (x - c.srcX) ** 2 + (z - c.srcZ) ** 2;
      if (d < bestDistance) {
        bestDistance = d;
        best = c;
      }
    }
    return best && toPixel(MAP_BY_MASTER[best.master], x + best.addX, z + best.addZ);
  };
}

/** Rumbo de `to` visto desde `from` (la y de la imagen crece hacia el sur). */
export function directionOf(from: { x: number; y: number }, to: { x: number; y: number }): Direction {
  const clockwiseFromNorth = Math.atan2(to.x - from.x, from.y - to.y);
  return DIRECTIONS[(Math.round(clockwiseFromNorth / (Math.PI / 4)) + 8) % 8]!;
}

// --- Nombres ---------------------------------------------------------------------------------------

export const plain = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").replace(/[’']/g, "").toLowerCase().trim();

/** Nombre inglés → { en, es } con el texto oficial del juego, si existe. */
export function officialName(en: string, tables: { en: Fmg; es: Fmg }[]): ItemName {
  for (const t of tables) {
    const id = Object.keys(t.en).find((k) => t.en[k] && plain(t.en[k]) === plain(en) && t.es[k]?.trim());
    if (id) return { en, es: t.es[id]!.trim() };
  }
  return { en };
}

// --- Vendedores y recuerdos ------------------------------------------------------------------------

/** Vendedor en ShopLineupParam ("[Vendedor - detalle] Objeto") → nombre del NPC en el mapa. */
const SELLERS: Record<string, string> = {
  "Gatekeeper Gostoc": "Gatekeeper Gostoc",
  "Knight Bernahl": "Knight Bernahl",
  "Sorcerer Rogier": "Sorcerer Rogier",
  "Sorceress Sellen": "Sorceress Sellen",
  Patches: "Patches",
  "D Hunter of The Dead": "D, Hunter of the Dead",
  Gowry: "Sage Gowry",
  "Preceptor Seluvis": "Preceptor Seluvis",
  "Pidia Carian Servant": "Pidia, Carian Servant",
  "Brother Corhyn": "Brother Corhyn",
  Miriel: "Miriel, Pastor of Vows",
  "Merchant Kale": "Merchant Kalé",
  "Twin Maiden Husks": "Twin Maiden Husks",
  "Dragon Communion": "Church of Dragon Communion",
};

/** Los mercaderes ambulantes comparten nombre: se elige el más cercano a este punto conocido. */
const MERCHANTS: Record<string, [name: string, map: MapId, x: number, y: number]> = {
  "Merchant - Coastal Cave": ["Nomadic Merchant", "surface", 3565, 7395],
  "Merchant - North Limgrave": ["Nomadic Merchant", "surface", 4132, 6555],
  "Merchant - East Limgrave": ["Nomadic Merchant", "surface", 4558, 7183],
  "Merchant - East Weeping Peninsula": ["Nomadic Merchant", "surface", 4298, 8175],
  "Isolated Merchant - Weeping Peninsula": ["Isolated Merchant", "surface", 3463, 8220],
  "Isolated Merchant - Dragonbarrow": ["Isolated Merchant", "surface", 5159, 6095],
  "Merchant - Liurnia of the Lakes": ["Nomadic Merchant", "surface", 2724, 6142],
  "Merchant - North Liurnia": ["Nomadic Merchant", "surface", 2194, 3979],
  "Merchant - Altus Plateau": ["Nomadic Merchant", "surface", 3303, 3075],
  "Hermit Merchant - Leyndell": ["Hermit Merchant", "surface", 3947, 2943],
  "Merchant - Siofra River": ["Abandoned Merchant", "underground", 5103, 6668],
};

/** Recuerdo → flag de derrota del boss que lo da. */
const REMEMBRANCE_BOSS: Record<string, number> = {
  "Remembrance of the Grafted": 10000800,
  "Remembrance of the Starscourge": 1252380800,
  "Remembrance of the Omen King": 11000800,
  "Remembrance of the Blasphemous": 16000800,
  "Remembrance of the Rot Goddess": 15000800,
  "Remembrance of the Blood Lord": 12050800,
  "Remembrance of the Black Blade": 13000800,
  "Remembrance of Hoarah Loux": 11050800,
  "Remembrance of the Dragonlord": 13000830,
  "Remembrance of The Full Moon Queen": 14000800,
  "Remembrance of the Lichdragon": 12030850,
  "Remembrance of the Fire Giant": 1052520800,
  "Remembrance of the Regal Ancestor": 12090800,
  "Elden Remembrance": 19000800,
  "Remembrance of the Naturalborn": 12040800,
  "Remembrance of the Twin Moon Knight": 2048440800,
  "Remembrance of the Wild Boar Rider": 2049480800,
  "Remembrance of Putrescence": 22000800,
  "Remembrance of the Saint of the Bud": 2044450800,
  "Remembrance of the Lord of Frenzied Flame": 28000800,
  "Remembrance of the Shadow Sunflower": 2050480800,
  "Remembrance of the Impaler": 21010800,
  "Remembrance of the Mother of Fingers": 25000800,
  "Remembrance of a God and a Lord": 20010800,
};

/** Lotes cuya posición en la fuente es errónea (el evento está en otro mapa): posición correcta. */
const LOT_FIXES: Record<number, { mapId: string; x: number; z: number }> = {
  // Dark Moon Greatsword: la da Ranni bajo la Catedral de Manus Celes, no en el río Ainsel.
  103930: { mapId: "m60_35_42_00", x: 32.7, z: 5.2 },
};

// --- Conversión ------------------------------------------------------------------------------------

const LOT_SLOTS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
const LOT_KINDS: Record<number, "goods" | "weapon" | "ash" | undefined> = {
  1: "goods",
  2: "weapon",
  5: "ash",
};
const SHOP_KINDS: Record<string, "goods" | "weapon" | "ash" | undefined> = {
  "0": "weapon",
  "3": "goods",
  "4": "ash",
};
/** Más de esto no ayuda: son enemigos comunes repartidos por todo el mapa. */
const MAX_PLACES = 6;
/** Dos enemigos iguales a menos de esta distancia cuentan como el mismo sitio. */
const SAME_PLACE = 200;
const SOURCE_ORDER: PlaceSource[] = ["pickup", "reward", "remembrance", "shop", "drop"];

export interface Spot extends MapPosition {
  dungeon?: string;
}

/** Gracia de referencia de un punto, con la distancia y el rumbo desde ella. */
export type WithGrace = (p: Spot) => Pick<ItemPlace, "grace" | "distance" | "direction"> | undefined;

export function convertLocations(src: LocationSources, items: GeneratedItem[]) {
  const project = createProject(src.conv);
  const locate = (mapId: string, x: number, z: number): Spot | undefined => {
    const p = project(mapId, x, z);
    return p && { ...p, dungeon: dungeonOf(mapId) };
  };
  const names = [src.npcNames, src.placeNames];

  // Gracias.
  const markerById = new Map(src.markers.map((m) => [m.entityId, m]));
  const graces: Grace[] = [];
  const graceDungeon = new Map<string, string | undefined>();
  for (const g of src.graces) {
    const m = markerById.get(g.bonfireEntityId);
    const p = m && locate(m.mapId, m.x, m.z);
    if (!p) continue;
    const id = `grace-${g.flagId}`;
    graceDungeon.set(id, p.dungeon);
    const name = officialName(g.name, [src.placeNames, src.npcNames]);
    graces.push({ id, name, dlc: g.isDlc ? "sote" : "base", map: p.map, x: p.x, y: p.y });
  }

  // Bosses: los que pelean en grupo salen repetidos con el mismo flag; basta el primero.
  const bosses = new Map<string, BossMarker>();
  const bossSpot = new Map<number, Spot>();
  for (const b of src.bosses) {
    const id = `boss-${b.defeatFlagId}`;
    const p = locate(b.mapId, b.x, b.z);
    if (!b.name || !p || bosses.has(id)) continue;
    bossSpot.set(b.defeatFlagId, p);
    bosses.set(id, {
      id,
      name: officialName(b.name, names),
      dlc: b.isDlc ? "sote" : "base",
      map: p.map,
      x: p.x,
      y: p.y,
    });
  }

  /** Gracia de referencia: dentro de una mazmorra, la suya; fuera, la más cercana al aire libre. */
  const withGrace: WithGrace = (p) => {
    const sameMap = graces.filter((g) => g.map === p.map);
    const preferred = sameMap.filter((g) => graceDungeon.get(g.id) === p.dungeon);
    const candidates = preferred.length > 0 ? preferred : sameMap;
    let best: Grace | undefined;
    let distance = Infinity;
    for (const g of candidates) {
      const d = Math.hypot(g.x - p.x, g.y - p.y);
      if (d < distance) {
        distance = d;
        best = g;
      }
    }
    return best && { grace: best.id, distance: Math.round(distance), direction: directionOf(best, p) };
  };

  // Objetos del catálogo por nombre inglés (las armas y los hechizos van en tablas distintas).
  const isSpell = (i: GeneratedItem) => i.category === "sorcery" || i.category === "incantation";
  const isAsh = (i: GeneratedItem) => i.category === "ash-of-war";
  const armByName = new Map(
    items.filter((i) => !isSpell(i) && !isAsh(i)).map((i) => [plain(i.name.en), i.id]),
  );
  const ashByName = new Map(items.filter(isAsh).map((i) => [plain(i.name.en), i.id]));
  const spellByName = new Map(items.filter(isSpell).map((i) => [plain(i.name.en), i.id]));
  /** itemId del juego → id del catálogo. Las variantes por afinidad suman 100…1200 al id del arma. */
  const catalogId = (kind: "weapon" | "goods" | "ash", gameId: number): string | undefined => {
    if (kind === "ash") return ashByName.get(plain(src.gemNames[gameId] ?? ""));
    if (kind === "goods") return spellByName.get(plain(src.goodsNames[gameId] ?? ""));
    const base = src.weaponNames[gameId - (gameId % 10000)];
    return armByName.get(plain(base ?? ""));
  };

  const found = new Map<string, ItemPlace[]>();
  const add = (
    itemId: string | undefined,
    p: Spot | undefined,
    source: PlaceSource,
    extra: Pick<ItemPlace, "chance" | "who" | "approx"> = {},
  ) => {
    const grace = p && withGrace(p);
    if (!itemId || !p || !grace) return;
    const list = found.get(itemId) ?? [];
    found.set(itemId, list);
    const same = list.find(
      (o) =>
        o.source === source &&
        o.map === p.map &&
        Math.hypot(o.x - p.x, o.y - p.y) <= (source === "drop" ? SAME_PLACE : 10),
    );
    if (same) return;
    list.push({
      map: p.map,
      x: p.x,
      y: p.y,
      source,
      ...extra,
      ...(p.dungeon ? { indoors: true } : {}),
      ...grace,
    });
  };

  // 1. Objetos colocados en el mundo. El juego entrega juntas las filas consecutivas de un lote.
  const lotTables = {
    map: new Map(src.mapLots.map((r) => [Number(r.ID), r])),
    enemy: new Map(src.enemyLots.map((r) => [Number(r.ID), r])),
  };
  const npcById = new Map(src.npcs.map((r) => [Number(r.ID), r]));
  const enemyName = (npcParamId: number | null): ItemName | undefined => {
    const id = npcById.get(npcParamId ?? -1)?.nameId ?? "";
    const en = src.npcNames.en[id]?.trim();
    const es = src.npcNames.es[id]?.trim();
    return en ? { en, ...(es ? { es } : {}) } : undefined;
  };
  for (const pl of src.placements) {
    const { mapId, x, z } = LOT_FIXES[pl.lotId] ?? pl;
    const p = locate(mapId, x, z);
    if (!p) continue;
    const drop = pl.source === "enemy";
    const table = drop ? lotTables.enemy : lotTables.map;
    const kind =
      pl.itemType === "ash-of-war"
        ? "ash"
        : pl.itemType === "weapon" || pl.itemType === "goods"
          ? pl.itemType
          : undefined;
    const approx = x === 0 && z === 0;
    const who = drop ? enemyName(pl.npcParamId) : undefined;
    const extra = { ...(who ? { who } : {}), ...(approx ? { approx } : {}) };
    // Un enemigo que da algo seguro (chance 1) es una recompensa, no un botín al azar.
    const sourceOf = (chance: number): PlaceSource =>
      pl.source === "event" ? "reward" : !drop ? "pickup" : chance >= 1 ? "reward" : "drop";
    const chanceOf = (chance: number) => (sourceOf(chance) === "drop" ? { chance } : {});
    if (kind) add(catalogId(kind, pl.itemId), p, sourceOf(pl.chance), { ...extra, ...chanceOf(pl.chance) });

    for (let lot = pl.lotId + 1; table.has(lot); lot++) {
      const row = table.get(lot)!;
      const total = LOT_SLOTS.reduce((sum, n) => sum + Number(row[`lotItemBasePoint0${n}`]), 0);
      for (const n of LOT_SLOTS) {
        const points = Number(row[`lotItemBasePoint0${n}`]);
        // Categoría del lote: 1 = objetos (incluye hechizos), 2 = armas, 5 = cenizas de guerra.
        const category = Number(row[`lotItemCategory0${n}`]);
        const gameId = Number(row[`lotItemId0${n}`]);
        const lotKind = LOT_KINDS[category];
        if (!points || !gameId || !lotKind) continue;
        const chance = Math.round((points / total) * 1000) / 1000;
        if (chance <= 0) continue;
        add(catalogId(lotKind, gameId), p, sourceOf(chance), {
          ...extra,
          ...chanceOf(chance),
        });
      }
    }
  }

  // 2. Tiendas y recuerdos.
  const npcSpots = new Map<string, Spot[]>();
  for (const m of src.markers) {
    if (m.category !== "npc" || !m.displayName) continue;
    const p = locate(m.mapId, m.x, m.z);
    if (p) npcSpots.set(m.displayName, [...(npcSpots.get(m.displayName) ?? []), p]);
  }
  const unknownSellers = new Set<string>();
  for (const row of src.shops) {
    const label = /^\[(.*?)\]/.exec(row.Name ?? "")?.[1]?.trim();
    // equipType: 0 = arma, 3 = objeto (incluye hechizos), 4 = ceniza de guerra.
    const kind = SHOP_KINDS[row.equipType ?? ""];
    const itemId = kind && catalogId(kind, Number(row.equipId));
    if (!label || !itemId) continue;

    if (label in REMEMBRANCE_BOSS) {
      const flag = REMEMBRANCE_BOSS[label]!;
      const who = bosses.get(`boss-${flag}`)?.name;
      add(itemId, bossSpot.get(flag), "remembrance", who ? { who } : {});
      continue;
    }
    const merchant = MERCHANTS[label];
    const seller = merchant?.[0] ?? SELLERS[label] ?? SELLERS[label.split(" - ")[0]!];
    let spot = seller ? npcSpots.get(seller)?.[0] : undefined;
    if (merchant) {
      const [, map, x, y] = merchant;
      const distance = (s: Spot) => Math.hypot(s.x - x, s.y - y);
      spot = npcSpots
        .get(merchant[0])
        ?.filter((s) => s.map === map)
        .sort((a, b) => distance(a) - distance(b))[0];
    }
    if (!seller || !spot) unknownSellers.add(label);
    else add(itemId, spot, "shop", { who: officialName(seller, names) });
  }

  const locations: ItemLocations[] = [...found.entries()]
    .map(([id, places]) => {
      places.sort(
        (a, b) =>
          SOURCE_ORDER.indexOf(a.source) - SOURCE_ORDER.indexOf(b.source) ||
          (b.chance ?? 1) - (a.chance ?? 1) ||
          a.distance - b.distance,
      );
      const more = places.length - MAX_PLACES;
      return { id, places: places.slice(0, MAX_PLACES), ...(more > 0 ? { more } : {}) };
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);
  return {
    graces: graces.sort(byId),
    bossMarkers: [...bosses.values()].sort(byId),
    locations,
    unknownSellers: [...unknownSellers].sort(),
    locate,
    withGrace,
  };
}
