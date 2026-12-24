/**
 * Semillas Doradas y Lágrimas Sagradas como nodos de progreso `collectible`: una por recogida del juego
 * (una fila de ItemLotParam con su bandera). Función pura: recibe los datos ya leídos.
 * El recuento, con lo que queda fuera y por qué, está en DOCUMENTATION.md §3.5.
 */
import type { Boss, BossMarker, Collectible, Direction, ItemPlace, Zone } from "../../src/model";
import { NEXT_TO } from "../../src/map/directions";
import { dungeonOf, type RawPlacement, type Spot, type WithGrace } from "./locations";

/** Id del objeto en EquipParamGoods → tipo de coleccionable (su etiqueta en tags.yaml). */
const KINDS = {
  "10010": {
    tag: "golden-seed",
    name: { ca: "Llavor Daurada", es: "Semilla Dorada", en: "Golden Seed" },
  },
  "10020": {
    tag: "sacred-tear",
    name: { ca: "Llàgrima Sagrada", es: "Lágrima Sagrada", en: "Sacred Tear" },
  },
} as const;

/** Lotes que no se incluyen. Si aparece otro sin posición, el importador lo avisa. */
export const EXCLUDED: Record<string, string> = {
  "enemy:40": "Fila sin bandera y sin ningún NPC que la use: no es una recogida.",
  "map:112200": "Lote de un cadáver sin posición en la fuente.",
  "map:12015997": "La fuente lo pone encima del lote 11000990 (Leyndell), pero el lote es de Ainsel.",
  "map:39200170": "Sin posición en la fuente. Con las otras 12 lágrimas ya salen las que hay en el juego.",
};

/** Recompensas de boss: la semilla exige haberlo derrotado. */
const BOSS_REWARDS: Record<string, string> = {
  "map:10280": "ulcerated-tree-spirit-fringefolk",
  "map:20161": "putrid-tree-spirit-war-dead",
  "map:20180": "ulcerated-tree-spirit-giants-catacombs",
};

/** Regalos de NPC: la fuente sitúa el evento en otro mapa, así que van en la gracia donde se reciben. */
const GIFTS: Record<string, { grace: string; who: string }> = {
  "map:101910": { grace: "grace-76102", who: "Roderika" },
};

/** Solo existen en la capital sin quemar (la fuente no los coloca en la capital cinérea). */
const LOST_WITH_ROYAL_CAPITAL = new Set(["map:11001193"]);

/**
 * Zonas corregidas a mano: la automática (la del boss curado más cercano) falla en las fronteras
 * y en las mazmorras o el subsuelo.
 */
const ZONE_FIXES: Record<string, string> = {
  "map:1035460100": "liurnia-east", // fuera de la academia (no pide la llave), junto a su puerta este
  "map:1041380100": "stormhill", // ladera bajo la Cabaña en Colina Tormentosa
  "map:1043350100": "weeping-peninsula-overworld", // Iglesia de peregrinación
  "map:1046380100": "limgrave-east", // Tercera iglesia de Márika
  "map:14000990": "raya-lucaria-academy", // dentro de la academia (Aula académica)
  "map:1054550800": "mountaintops-of-the-giants", // Farum Azula se dibuja encima de esta parte del mapa
};

const DIRECTION_WORDS: Record<Direction, { ca: string; es: string; en: string }> = {
  n: { ca: "al nord de", es: "al norte de", en: "north of" },
  ne: { ca: "al nord-est de", es: "al noreste de", en: "north-east of" },
  e: { ca: "a l'est de", es: "al este de", en: "east of" },
  se: { ca: "al sud-est de", es: "al sureste de", en: "south-east of" },
  s: { ca: "al sud de", es: "al sur de", en: "south of" },
  sw: { ca: "al sud-oest de", es: "al suroeste de", en: "south-west of" },
  w: { ca: "a l'oest de", es: "al oeste de", en: "west of" },
  nw: { ca: "al nord-oest de", es: "al noroeste de", en: "north-west of" },
};

export interface CollectibleSources {
  mapLots: Record<string, string>[];
  enemyLots: Record<string, string>[];
  placements: RawPlacement[];
  locate: (mapId: string, x: number, z: number) => Spot | undefined;
  withGrace: WithGrace;
  graces: { id: string; name: { en: string; es?: string }; map: ItemPlace["map"]; x: number; y: number }[];
  markers: BossMarker[];
  bosses: Boss[];
  zones: Zone[];
}

export function convertCollectibles(src: CollectibleSources) {
  const graceById = new Map(src.graces.map((g) => [g.id, g]));
  const markerById = new Map(src.markers.map((m) => [m.id, m]));
  const zoneById = new Map(src.zones.map((z) => [z.id, z]));
  const bossById = new Map(src.bosses.map((b) => [b.id, b]));

  /** Zona del boss curado más cercano en el mismo mapa. */
  const nearestZone = (p: ItemPlace): string | undefined => {
    let best: string | undefined;
    let distance = Infinity;
    for (const boss of src.bosses) {
      const m = boss.marker ? markerById.get(boss.marker) : undefined;
      if (!m || m.map !== p.map || boss.dlc !== "base") continue;
      const d = Math.hypot(m.x - p.x, m.y - p.y);
      if (d < distance) {
        distance = d;
        best = boss.zone;
      }
    }
    return best;
  };

  /** El sitio del lote: su colocación o, en un lote encadenado, la de la fila anterior más cercana. */
  const spotOf = (id: number, ids: Set<number>, enemy: boolean) => {
    for (let lot = id; ids.has(lot); lot--) {
      for (const pl of src.placements) {
        if (pl.lotId !== lot || (pl.source === "enemy") !== enemy) continue;
        const spot = src.locate(pl.mapId, pl.x, pl.z);
        if (spot) return { ...spot, dungeon: dungeonOf(pl.mapId), approx: pl.x === 0 && pl.z === 0 };
      }
    }
    return undefined;
  };

  const found: { key: string; node: Collectible & { place: ItemPlace } }[] = [];
  const excluded: string[] = [];
  const unknown: string[] = [];
  for (const [table, rows] of [
    ["map", src.mapLots],
    ["enemy", src.enemyLots],
  ] as const) {
    const ids = new Set(rows.map((r) => Number(r.ID)));
    for (const row of rows) {
      let itemId: keyof typeof KINDS | undefined;
      let amount = 0;
      for (let n = 1; n <= 8; n++) {
        const id = row[`lotItemId0${n}`];
        if (row[`lotItemCategory0${n}`] !== "1" || (id !== "10010" && id !== "10020")) continue;
        itemId = id;
        amount += Number(row[`lotItemNum0${n}`]);
      }
      if (!itemId) continue;
      const key = `${table}:${row.ID}`;
      if (key in EXCLUDED) {
        excluded.push(key);
        continue;
      }

      const gift = GIFTS[key];
      const boss = bossById.get(BOSS_REWARDS[key] ?? "");
      const at = gift && graceById.get(gift.grace);
      const spot = at
        ? { map: at.map, x: at.x, y: at.y, approx: true }
        : spotOf(Number(row.ID), ids, table === "enemy");
      const grace = spot && src.withGrace(spot);
      if (!spot || !grace) {
        unknown.push(key);
        continue;
      }
      const who = boss
        ? { en: boss.name.en, es: boss.name.es }
        : gift
          ? { en: gift.who, es: gift.who }
          : undefined;
      const place: ItemPlace = {
        map: spot.map,
        x: spot.x,
        y: spot.y,
        source: boss || gift ? "reward" : "pickup",
        ...(who ? { who } : {}),
        ...(spot.approx ? { approx: true } : {}),
        ...("dungeon" in spot && spot.dungeon ? { indoors: true } : {}),
        ...grace,
      };

      const zoneId = boss?.zone ?? ZONE_FIXES[key] ?? nearestZone(place);
      const zone = zoneById.get(zoneId ?? "");
      if (!zone) throw new Error(`${key}: sin zona (${zoneId})`);

      const kind = KINDS[itemId];
      found.push({
        key,
        node: {
          id: `${kind.tag}-${row.ID}`,
          kind: "collectible",
          name: { ...kind.name },
          dlc: "base",
          zone: zone.id,
          tags: [kind.tag],
          spoilerTier: zone.spoilerTier,
          ...(boss
            ? {
                requires: {
                  mode: "all",
                  conditions: [{ type: "boss", boss: boss.id, state: "defeated" }],
                },
              }
            : {}),
          ...(LOST_WITH_ROYAL_CAPITAL.has(key)
            ? {
                lostIf: {
                  mode: "all",
                  conditions: [{ type: "event", event: "leyndell-turned-to-ash", state: "happened" }],
                },
              }
            : {}),
          ...(amount > 1 ? { amount } : {}),
          place,
        },
      });
    }
  }

  // Nombre: «Semilla Dorada · <gracia>»; si se repite, con el rumbo; si aún se repite, numerado.
  const label = (node: (typeof found)[number]["node"], withDirection: boolean) => {
    const grace = graceById.get(node.place.grace)!.name;
    const names = KINDS[node.id.startsWith("golden-seed") ? "10010" : "10020"].name;
    const times = node.amount ? ` (×${node.amount})` : "";
    const make = (language: "ca" | "es" | "en") => {
      const where = language === "en" ? grace.en : (grace.es ?? grace.en);
      const direction = withDirection ? `${DIRECTION_WORDS[node.place.direction][language]} ` : "";
      return `${names[language]} · ${direction}${where}${times}`;
    };
    return { ca: make("ca"), es: make("es"), en: make("en") };
  };
  const count = (values: string[]) => (value: string) => values.filter((v) => v === value).length;
  const plain = count(found.map((f) => label(f.node, false).en));
  // Junto a la gracia no hay rumbo que dar.
  const names = found.map((f) =>
    label(f.node, f.node.place.distance >= NEXT_TO && plain(label(f.node, false).en) > 1),
  );
  const repeated = count(names.map((n) => n.en));
  found.forEach((f, i) => {
    const name = names[i]!;
    const order = names.slice(0, i + 1).filter((n) => n.en === name.en).length;
    const suffix = repeated(name.en) > 1 ? ` (${order})` : "";
    f.node.name = { ca: name.ca + suffix, es: name.es + suffix, en: name.en + suffix };
  });

  // En el orden de las zonas (el de la ruta recomendada).
  const order = new Map(src.zones.map((z, i) => [z.id, i]));
  const collectibles = found
    .map((f) => f.node)
    .sort((a, b) => order.get(a.zone)! - order.get(b.zone)! || a.id.localeCompare(b.id));
  return { collectibles, excluded, unknown };
}
