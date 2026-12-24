import { z } from "zod";
import { DlcSchema, IdSchema } from "./common";
import { ItemNameSchema } from "./catalog";

/** Los tres mapas del juego. Cada uno tiene su propia pirámide de teselas (public/media/game/map/<id>). */
export const MAP_IDS = ["surface", "underground", "shadow"] as const;
export const MapIdSchema = z.enum(MAP_IDS);
export type MapId = z.infer<typeof MapIdSchema>;

/** Lado del mapa en píxeles a resolución completa. 1 píxel = 1 metro del juego. */
export const MAP_SIZE = 10496;

const coordinate = z.number().min(0).max(MAP_SIZE);

/** Posición en un mapa: x crece hacia el este, y crece hacia el sur (como en una imagen). */
export const MapPositionSchema = z.strictObject({ map: MapIdSchema, x: coordinate, y: coordinate });
export type MapPosition = z.infer<typeof MapPositionSchema>;

/** Lugar de gracia. Id: "grace-<flag del juego>", estable entre versiones. */
export const GraceSchema = z.strictObject({
  id: IdSchema,
  name: ItemNameSchema,
  dlc: DlcSchema,
  ...MapPositionSchema.shape,
});
export type Grace = z.infer<typeof GraceSchema>;

/** Dónde se pelea contra un boss. Id: "boss-<flag de derrota>". Un Boss curado lo enlaza con `marker`. */
export const BossMarkerSchema = z.strictObject({
  id: IdSchema,
  name: ItemNameSchema,
  dlc: DlcSchema,
  ...MapPositionSchema.shape,
});
export type BossMarker = z.infer<typeof BossMarkerSchema>;

/**
 * pickup: en el suelo, un cadáver o un cofre · reward: lo da un boss o un evento ·
 * remembrance: se cambia por el recuerdo del boss (el punto es donde se pelea contra él) ·
 * drop: lo suelta un enemigo · shop: lo vende o cambia un NPC
 */
export const PLACE_SOURCES = ["pickup", "reward", "remembrance", "shop", "drop"] as const;
export const PlaceSourceSchema = z.enum(PLACE_SOURCES);
export type PlaceSource = z.infer<typeof PlaceSourceSchema>;

export const DIRECTIONS = ["n", "ne", "e", "se", "s", "sw", "w", "nw"] as const;
export const DirectionSchema = z.enum(DIRECTIONS);
export type Direction = z.infer<typeof DirectionSchema>;

/** Un sitio donde se consigue un objeto, con la gracia de referencia ya calculada. */
export const ItemPlaceSchema = z.strictObject({
  ...MapPositionSchema.shape,
  source: PlaceSourceSchema,
  /** Probabilidad (0–1], solo en `drop`. */
  chance: z.number().gt(0).max(1).optional(),
  /** Quién lo suelta, lo vende o lo da, si se sabe. */
  who: ItemNameSchema.optional(),
  /** El juego no da la posición exacta: el punto es el centro de su cuadrícula. */
  approx: z.boolean().optional(),
  /** Dentro de una mazmorra o castillo: el punto cae sobre el mapa, pero el objeto está en su interior. */
  indoors: z.boolean().optional(),
  /** Gracia de referencia y dónde queda el objeto visto desde ella. */
  grace: IdSchema,
  distance: z.number().int().min(0),
  direction: DirectionSchema,
});
export type ItemPlace = z.infer<typeof ItemPlaceSchema>;

/** Casillas que existen de cada mapa ("zoom/fila/columna"): las de océano vacío no se descargan. */
export const MapTilesSchema = z.strictObject({ id: MapIdSchema, tiles: z.array(z.string()) });
export type MapTiles = z.infer<typeof MapTilesSchema>;

export const ItemLocationsSchema = z.strictObject({
  /** Id del objeto del catálogo. */
  id: IdSchema,
  places: z.array(ItemPlaceSchema).min(1),
  /** Sitios que no se han guardado porque había demasiados (enemigos comunes). */
  more: z.number().int().min(1).optional(),
});
export type ItemLocations = z.infer<typeof ItemLocationsSchema>;

/** public/data/map.<hash>.json: se descarga aparte, solo al abrir el mapa o la ficha de un objeto. */
export const MapDataSchema = z.strictObject({
  graces: z.array(GraceSchema),
  bossMarkers: z.array(BossMarkerSchema),
  itemLocations: z.array(ItemLocationsSchema),
  tiles: z.array(MapTilesSchema),
});
export type MapData = z.infer<typeof MapDataSchema>;

/** Ficheros de data/generated que forman MapData. */
export const MAP_FILES = {
  graces: "graces",
  bossMarkers: "boss-markers",
  itemLocations: "item-locations",
  tiles: "map-tiles",
} as const satisfies Record<keyof MapData, string>;
