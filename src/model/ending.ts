import { z } from "zod";
import { DlcSchema, IdSchema, LocalizedSchema, SpoilerTierSchema } from "./common";
import { ConditionSchema } from "./condition";

/** Algo que NO hay que hacer para no bloquear un final. */
export const AvoidRuleSchema = z.strictObject({
  condition: ConditionSchema,
  /** "Evitar hasta haber completado X". Sin `before`, hay que evitarlo siempre. */
  before: IdSchema.optional(),
  reason: LocalizedSchema,
});
export type AvoidRule = z.infer<typeof AvoidRuleSchema>;

export const EndingSchema = z.strictObject({
  id: IdSchema,
  name: LocalizedSchema,
  dlc: DlcSchema,
  /** Nodos a completar, en orden recomendado. */
  steps: z.array(IdSchema).min(1),
  avoid: z.array(AvoidRuleSchema),
  /** Si se cumple, el final es imposible. */
  blockedIf: ConditionSchema,
  spoilerTier: SpoilerTierSchema,
});
export type Ending = z.infer<typeof EndingSchema>;
