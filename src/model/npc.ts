import { z } from "zod";
import {
  DlcSchema,
  GameImageSchema,
  IdSchema,
  LocalizedSchema,
  SpoilerTierSchema,
  UrlSchema,
} from "./common";
import { ConditionSchema } from "./condition";

/**
 * NPC con misión. Los pasos son nodos `kind: "quest-step"` (quest-steps.yaml)
 * y aquí solo se listan sus ids, en orden.
 */
export const NpcSchema = z.strictObject({
  id: IdSchema,
  name: LocalizedSchema,
  dlc: DlcSchema,
  questSteps: z.array(IdSchema),
  /** P. ej. matar al NPC o quemar el Árbol antes de cierto paso. */
  failsIf: ConditionSchema.optional(),
  spoilerTier: SpoilerTierSchema,
  wikiUrl: UrlSchema.optional(),
  image: GameImageSchema.optional(),
});
export type Npc = z.infer<typeof NpcSchema>;
