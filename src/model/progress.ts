import { z } from "zod";
import {
  DlcSchema,
  GameImageSchema,
  IdSchema,
  LevelRangeSchema,
  LocalizedSchema,
  SpoilerTierSchema,
  UrlSchema,
} from "./common";
import { ConditionSchema } from "./condition";
import { ItemPlaceSchema } from "./location";

/** Región del mapa (Necrolimbo, Liurnia…). Agrupa zonas; no es un nodo de progresión. */
export const RegionSchema = z.strictObject({
  id: IdSchema,
  name: LocalizedSchema,
  dlc: DlcSchema,
  order: z.number().int().min(0),
  spoilerTier: SpoilerTierSchema,
});
export type Region = z.infer<typeof RegionSchema>;

export const NODE_KINDS = ["zone", "boss", "event", "key-item", "collectible", "quest-step"] as const;
export const NodeKindSchema = z.enum(NODE_KINDS);
export type NodeKind = z.infer<typeof NodeKindSchema>;

/** Campos comunes a todos los nodos de progresión. El motor los trata a todos igual. */
const nodeBase = {
  id: IdSchema,
  name: LocalizedSchema,
  dlc: DlcSchema,
  region: IdSchema.optional(),
  /** Dónde está (para bosses, objetos, coleccionables…). */
  zone: IdSchema.optional(),
  /** Cuándo pasa a estar disponible. */
  requires: ConditionSchema.optional(),
  /** Cuándo deja de ser posible. */
  lostIf: ConditionSchema.optional(),
  /** Qué se da por hecho si está completado. */
  implies: z.array(IdSchema).optional(),
  /** "great-rune", "remembrance", "golden-seed"… */
  tags: z.array(IdSchema).optional(),
  spoilerTier: SpoilerTierSchema,
  notes: LocalizedSchema.optional(),
  wikiUrl: UrlSchema.optional(),
  videoUrl: UrlSchema.optional(),
  /** Imagen del juego opcional (ver LICENSE-IMAGES.md). */
  image: GameImageSchema.optional(),
};

export const ZoneSchema = z.strictObject({
  ...nodeBase,
  kind: z.literal("zone"),
  recommendedLevel: LevelRangeSchema,
  /** Zona contenedora (p. ej. una mazmorra dentro de una zona abierta). */
  parent: IdSchema.optional(),
});
export type Zone = z.infer<typeof ZoneSchema>;

export const BossSchema = z.strictObject({
  ...nodeBase,
  kind: z.literal("boss"),
  zone: IdSchema,
  /** Punto del mapa: id de data/generated/boss-markers.json ("boss-10000800"). */
  marker: IdSchema.optional(),
  mandatory: z.boolean(),
  remembrance: z.boolean(),
  recommendedLevel: LevelRangeSchema,
});
export type Boss = z.infer<typeof BossSchema>;

export const EventSchema = z.strictObject({
  ...nodeBase,
  kind: z.literal("event"),
});
export type GameEvent = z.infer<typeof EventSchema>;

export const KeyItemSchema = z.strictObject({
  ...nodeBase,
  kind: z.literal("key-item"),
});
export type KeyItem = z.infer<typeof KeyItemSchema>;

export const CollectibleSchema = z.strictObject({
  ...nodeBase,
  kind: z.literal("collectible"),
  zone: IdSchema,
  /** Dónde se recoge (solo en los importados: data/generated/collectibles.json). */
  place: ItemPlaceSchema.optional(),
  /** Cuántas unidades da la recogida, si son más de una. */
  amount: z.number().int().min(2).optional(),
});
export type Collectible = z.infer<typeof CollectibleSchema>;

export const QuestStepSchema = z.strictObject({
  ...nodeBase,
  kind: z.literal("quest-step"),
  /** NPC al que pertenece el paso. */
  npc: IdSchema,
});
export type QuestStep = z.infer<typeof QuestStepSchema>;

export const ProgressNodeSchema = z.discriminatedUnion("kind", [
  ZoneSchema,
  BossSchema,
  EventSchema,
  KeyItemSchema,
  CollectibleSchema,
  QuestStepSchema,
]);
export type ProgressNode = z.infer<typeof ProgressNodeSchema>;
