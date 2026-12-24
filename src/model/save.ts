import { z } from "zod";
import { IdSchema, LanguageSchema, NpcStateSchema, StatSchema } from "./common";
import { AffinitySchema } from "./catalog";

export const SAVE_SCHEMA_VERSION = 3;

export const STARTING_CLASSES = [
  "vagabond",
  "warrior",
  "hero",
  "bandit",
  "astrologer",
  "prophet",
  "samurai",
  "prisoner",
  "confessor",
  "wretch",
] as const;
export const StartingClassSchema = z.enum(STARTING_CLASSES);
export type StartingClass = z.infer<typeof StartingClassSchema>;

export const PlayerSchema = z.object({
  name: z.string().max(60),
  level: z.number().int().min(1).max(713),
  startingClass: StartingClassSchema.optional(),
  stats: z.partialRecord(StatSchema, z.number().int().min(1).max(99)),
});
export type Player = z.infer<typeof PlayerSchema>;

export const SavedBuildSchema = z.object({
  name: z.string().max(60),
  items: z.array(IdSchema),
  affinities: z.record(IdSchema, AffinitySchema),
  /** Ceniza de guerra puesta en cada arma: id del arma → id de la ceniza. */
  ashes: z.record(IdSchema, IdSchema),
  /** Calcular la Fuerza como si las armas se llevaran a dos manos. */
  twoHanded: z.boolean(),
  /** Sin elegir, la web sugiere la que llega con menos nivel. */
  startingClass: StartingClassSchema.optional(),
});
export type SavedBuild = z.infer<typeof SavedBuildSchema>;

export const SettingsSchema = z.object({
  spoilerMode: z.boolean(),
  language: LanguageSchema,
});
export type Settings = z.infer<typeof SettingsSchema>;

/**
 * Partida guardada (localStorage y fichero JSON exportado).
 * Solo se guardan los nodos que marca el usuario; los deducidos se recalculan al cargar.
 * Los ids desconocidos no se rechazan aquí: los descarta storage al importar, con aviso.
 */
export const SaveFileSchema = z.object({
  schemaVersion: z.literal(SAVE_SCHEMA_VERSION),
  app: z.literal("elden-tool"),
  dataVersion: z.string(),
  updatedAt: z.iso.datetime({ offset: true }),
  player: PlayerSchema,
  completed: z.array(IdSchema),
  npcStates: z.record(IdSchema, NpcStateSchema),
  targetEnding: IdSchema.optional(),
  build: SavedBuildSchema,
  settings: SettingsSchema,
});
export type SaveFile = z.infer<typeof SaveFileSchema>;
