import { z } from "zod";
import { DlcSchema, GameImageSchema, IdSchema, LocalizedSchema, StatSchema, UrlSchema } from "./common";
import { ConditionSchema } from "./condition";

export const ITEM_CATEGORIES = [
  "weapon",
  "shield",
  "catalyst",
  "sorcery",
  "incantation",
  "ash-of-war",
] as const;
export const ItemCategorySchema = z.enum(ITEM_CATEGORIES);
export type ItemCategory = z.infer<typeof ItemCategorySchema>;

export const GradeSchema = z.enum(["S", "A", "B", "C", "D", "E", "-"]);
export type Grade = z.infer<typeof GradeSchema>;

export const AFFINITIES = [
  "standard",
  "heavy",
  "keen",
  "quality",
  "fire",
  "flame-art",
  "lightning",
  "sacred",
  "magic",
  "cold",
  "poison",
  "blood",
  "occult",
] as const;
export const AffinitySchema = z.enum(AFFINITIES);
export type Affinity = z.infer<typeof AffinitySchema>;

export const DamageTypeSchema = z.enum(["physical", "magic", "fire", "lightning", "holy"]);
export type DamageType = z.infer<typeof DamageTypeSchema>;

export const StatusEffectSchema = z.enum(["bleed", "frost", "poison", "rot", "sleep", "madness", "death"]);
export type StatusEffect = z.infer<typeof StatusEffectSchema>;

/** Familias de hechizos que un catalizador (o arma) potencia, según su texto de efecto en el juego. */
export const BOOSTED_SPELLS = [
  "crystalian-sorcery",
  "gravity-sorcery",
  "thorn-sorcery",
  "death-sorcery",
  "full-moon-sorcery",
  "stonedigger-sorcery",
  "glintblade-sorcery",
  "carian-sword-sorcery",
  "invisibility-sorcery",
  "lava-sorcery",
  "finger-sorcery",
  "giants-flame-incantations",
  "fundamentalist-incantations",
  "bestial-incantations",
  "dragon-cult-incantations",
  "dragon-communion-incantations",
  "frenzied-flame-incantations",
  "godslayer-incantations",
  "miquella-incantations",
  "messmer-flame-incantations",
  "spiral-incantations",
] as const;
export const BoostedSpellsSchema = z.enum(BOOSTED_SPELLS);
export type BoostedSpells = z.infer<typeof BoostedSpellsSchema>;

const nonNegative = z.number().min(0);
const StatRequirementsSchema = z.partialRecord(StatSchema, z.number().int().min(0).max(99));
const ScalingSchema = z.partialRecord(StatSchema, GradeSchema);

/** Cómo conseguir un objeto. `requires`/`lostIf` reutilizan el motor de progresión. */
export const AcquisitionSchema = z.strictObject({
  description: LocalizedSchema,
  zone: IdSchema.optional(),
  /** Id de un lugar de gracia ("grace-76100"): referencia escrita a mano cuando no hay ubicación importada. */
  grace: IdSchema.optional(),
  requires: ConditionSchema.optional(),
  lostIf: ConditionSchema.optional(),
  videoUrl: UrlSchema.optional(),
  wikiUrl: UrlSchema.optional(),
});
export type Acquisition = z.infer<typeof AcquisitionSchema>;

/**
 * Nombre de un objeto generado. La fuente solo trae el inglés: el español y el catalán
 * son opcionales y, si faltan, la web muestra el inglés (localizeName en src/i18n/translate.ts).
 */
export const ItemNameSchema = z.object({
  en: z.string().trim().min(1, "Falta el nombre en inglés"),
  es: z.string().trim().min(1, "El nombre en español no puede estar vacío").optional(),
  ca: z.string().trim().min(1, "El nombre en catalán no puede estar vacío").optional(),
});
export type ItemName = z.infer<typeof ItemNameSchema>;

/**
 * Parte numérica de un objeto: sale de Elden Ring Weapon Calculator (scripts/import-catalog.ts)
 * en data/generated y no se edita a mano.
 */
export const GeneratedItemSchema = z.strictObject({
  id: IdSchema,
  category: ItemCategorySchema,
  name: ItemNameSchema,
  dlc: DlcSchema,
  /** "straight-sword", "colossal-weapon"… */
  subtype: z.string().optional(),
  requirements: StatRequirementsSchema,
  // Armas, escudos y catalizadores
  /** Con mejora +0 y afinidad estándar. */
  scaling: ScalingSchema.optional(),
  scalingByAffinity: z.partialRecord(AffinitySchema, ScalingSchema).optional(),
  canInfuse: z.boolean().optional(),
  upgrade: z.enum(["smithing", "somber"]).optional(),
  baseDamage: z.partialRecord(DamageTypeSchema, nonNegative).optional(),
  statusBuildup: z.partialRecord(StatusEffectSchema, nonNegative).optional(),
  /** Se lleva una en cada mano: a dos manos no suma Fuerza. */
  paired: z.boolean().optional(),
  /** Hechizos que potencia (sobre todo catalizadores). */
  boosts: z.array(BoostedSpellsSchema).min(1).optional(),
  // Hechizos (fpCost también en las cenizas de guerra)
  /** Familias a las que pertenece el hechizo: los catalizadores con esa familia en `boosts` lo potencian. */
  groups: z.array(BoostedSpellsSchema).min(1).optional(),
  fpCost: nonNegative.optional(),
  slots: z.number().int().min(1).max(3).optional(),
  // Cenizas de guerra
  /** Afinidad que propone la ceniza al ponerla. */
  affinity: AffinitySchema.optional(),
  /** Tipos de arma (`subtype`) en los que se puede poner. */
  mountsOn: z.array(z.string()).min(1).optional(),
  /** En armas y escudos: se les puede poner una ceniza de guerra. */
  takesAsh: z.boolean().optional(),
});
export type GeneratedItem = z.infer<typeof GeneratedItemSchema>;

/**
 * Parte editorial de un objeto: data/curated/item-extras.yaml, se une por `id`.
 */
export const ItemExtraSchema = z.strictObject({
  id: IdSchema,
  tags: z.array(IdSchema).min(1),
  /** Opcional: se puede etiquetar un arma sin explicar todavía cómo se consigue. */
  acquisition: AcquisitionSchema.optional(),
  image: GameImageSchema.optional(),
});
export type ItemExtra = z.infer<typeof ItemExtraSchema>;

/** Objeto completo tal como lo descarga la web (public/data/items.json). */
export const CatalogItemSchema = z.strictObject({
  ...GeneratedItemSchema.shape,
  tags: z.array(IdSchema),
  acquisition: AcquisitionSchema.optional(),
  image: GameImageSchema.optional(),
});
export type CatalogItem = z.infer<typeof CatalogItemSchema>;

export const TAG_KINDS = ["mechanic", "theme", "type", "stat", "progress"] as const;
export const TagKindSchema = z.enum(TAG_KINDS);
export type TagKind = z.infer<typeof TagKindSchema>;

/**
 * Etiqueta. `mechanic`, `theme`, `type` y `stat` se usan en el catálogo de builds;
 * `progress` agrupa nodos de progresión ("great-rune", "golden-seed"…).
 */
export const TagSchema = z.strictObject({
  id: IdSchema,
  name: LocalizedSchema,
  kind: TagKindSchema,
});
export type Tag = z.infer<typeof TagSchema>;

export const PresetBuildSchema = z.strictObject({
  id: IdSchema,
  name: LocalizedSchema,
  description: LocalizedSchema,
  tags: z.array(IdSchema),
  items: z.array(IdSchema).min(1),
  suggestedStats: z.partialRecord(StatSchema, z.number().int().min(1).max(99)).optional(),
});
export type PresetBuild = z.infer<typeof PresetBuildSchema>;
