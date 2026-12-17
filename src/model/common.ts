import { z } from "zod";

/**
 * Identificador estable de cualquier registro.
 * kebab-case en inglés ("maliketh", "leyndell-royal-capital").
 * Nunca se renombra ni se reutiliza: las partidas guardadas lo referencian.
 */
export const IdSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "El id debe estar en kebab-case: minúsculas, números y guiones");
export type Id = z.infer<typeof IdSchema>;

/** Idiomas de la interfaz. El primero es el idioma por defecto. */
export const LANGUAGES = ["ca", "es", "en"] as const;
export const DEFAULT_LANGUAGE = LANGUAGES[0];
export const LanguageSchema = z.enum(LANGUAGES);
export type Language = z.infer<typeof LanguageSchema>;

/**
 * Texto traducido de los datos del juego.
 * Español e inglés son obligatorios (nombres oficiales del juego).
 * El catalán es opcional: el juego no tiene traducción oficial al catalán,
 * así que si falta se muestra el nombre oficial en español.
 */
export const LocalizedSchema = z.object({
  es: z.string().trim().min(1, "Falta la traducción al español"),
  en: z.string().trim().min(1, "Falta la traducción al inglés"),
  ca: z.string().trim().min(1, "La traducción al catalán no puede estar vacía").optional(),
});
export type Localized = z.infer<typeof LocalizedSchema>;

/** Atributos del personaje: VIG, MEN, RES, FUE, DES, INT, FE, ARC. */
export const STATS = ["vig", "min", "end", "str", "dex", "int", "fai", "arc"] as const;
export const StatSchema = z.enum(STATS);
export type Stat = z.infer<typeof StatSchema>;

/** Contenido al que pertenece un registro. La v1 solo usa "base". */
export const DlcSchema = z.enum(["base", "sote"]);
export type Dlc = z.infer<typeof DlcSchema>;

/** Nivel de spoiler: 0 = nada, 3 = final del juego. */
export const SpoilerTierSchema = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);
export type SpoilerTier = z.infer<typeof SpoilerTierSchema>;

/** Rango de nivel recomendado [mínimo, máximo]. */
export const LevelRangeSchema = z
  .tuple([z.number().int().min(1).max(713), z.number().int().min(1).max(713)])
  .refine(([min, max]) => min <= max, "El nivel mínimo no puede ser mayor que el máximo");
export type LevelRange = z.infer<typeof LevelRangeSchema>;

export const UrlSchema = z.url();

/**
 * Estados de un NPC que importan para las misiones:
 * - alive: vivo y amistoso (estado inicial).
 * - hostile: le has atacado y se ha vuelto hostil. Se puede revertir con la absolución
 *   (Rocío Celestial en la Iglesia de los Votos), así que no se trata como pérdida definitiva.
 * - dead: muerto.
 * - quest-completed / quest-failed: su misión ha terminado bien o mal.
 */
export const NPC_STATES = ["alive", "hostile", "dead", "quest-completed", "quest-failed"] as const;
export const NpcStateSchema = z.enum(NPC_STATES);
export type NpcState = z.infer<typeof NpcStateSchema>;

/**
 * Imagen del juego (propiedad de FromSoftware / Bandai Namco, ver LICENSE-IMAGES.md).
 * Todas viven en public/media/game/ para poder retirarlas de golpe.
 */
export const GAME_IMAGE_PREFIX = "/elden-tool/media/game/";

export const GameImageSchema = z.strictObject({
  /** Ruta pública tal como la guarda el editor: /elden-tool/media/game/<fichero>. */
  src: z
    .string()
    .regex(
      /^\/elden-tool\/media\/game\/[a-z0-9]+(-[a-z0-9]+)*\.(webp|png|jpg)$/,
      "La imagen debe estar en public/media/game/ y llamarse en kebab-case (.webp, .png o .jpg)",
    ),
  /** Página de donde se sacó (para atribuir y para poder localizarla si piden retirarla). */
  source: UrlSchema,
});
export type GameImage = z.infer<typeof GameImageSchema>;
