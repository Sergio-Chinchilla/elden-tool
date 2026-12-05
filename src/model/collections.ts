import { z } from "zod";
import {
  RegionSchema,
  ZoneSchema,
  BossSchema,
  EventSchema,
  KeyItemSchema,
  CollectibleSchema,
  QuestStepSchema,
} from "./progress";
import { NpcSchema } from "./npc";
import { EndingSchema } from "./ending";
import { ItemExtraSchema, PresetBuildSchema, TagSchema, GeneratedItemSchema } from "./catalog";

/**
 * Ficheros de data/curated y el esquema de cada uno.
 * Cada fichero es una lista YAML de registros.
 */
export const CURATED_COLLECTIONS = {
  regions: RegionSchema,
  zones: ZoneSchema,
  bosses: BossSchema,
  events: EventSchema,
  "key-items": KeyItemSchema,
  collectibles: CollectibleSchema,
  "quest-steps": QuestStepSchema,
  npcs: NpcSchema,
  endings: EndingSchema,
  tags: TagSchema,
  "item-extras": ItemExtraSchema,
  builds: PresetBuildSchema,
} as const;

export type CuratedCollectionName = keyof typeof CURATED_COLLECTIONS;

export type CuratedData = {
  [K in CuratedCollectionName]: z.infer<(typeof CURATED_COLLECTIONS)[K]>[];
};

/** Ficheros de data/generated (salida de scripts/import-catalog.ts). */
export const GENERATED_COLLECTIONS = {
  weapons: GeneratedItemSchema,
  shields: GeneratedItemSchema,
  sorceries: GeneratedItemSchema,
  incantations: GeneratedItemSchema,
  "ashes-of-war": GeneratedItemSchema,
} as const;

export type GeneratedCollectionName = keyof typeof GENERATED_COLLECTIONS;

export type GeneratedData = {
  [K in GeneratedCollectionName]: z.infer<(typeof GENERATED_COLLECTIONS)[K]>[];
};
