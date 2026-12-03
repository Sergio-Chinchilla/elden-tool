import { z } from "zod";
import { IdSchema, NpcStateSchema, type Id, type NpcState } from "./common";

/**
 * Condición: describe requisitos, bloqueos y pasos de finales.
 *
 * - `"margit"`                          → el nodo está completado
 * - `{ all: [...] }`                    → se cumplen todas
 * - `{ any: [...] }`                    → se cumple al menos una
 * - `{ not: ... }`                      → no se cumple
 * - `{ count: { tag, gte } }`           → hay al menos `gte` nodos completados con esa etiqueta
 * - `{ npc, state }`                    → el NPC está en ese estado
 * - `{ level: { gte } }`                → el jugador tiene al menos ese nivel
 */
export type Condition =
  | Id
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition }
  | { count: { tag: Id; gte: number } }
  | { npc: Id; state: NpcState }
  | { level: { gte: number } };

export const ConditionSchema: z.ZodType<Condition> = z.lazy(() =>
  z.union([
    IdSchema,
    z.strictObject({ all: z.array(ConditionSchema).min(1) }),
    z.strictObject({ any: z.array(ConditionSchema).min(1) }),
    z.strictObject({ not: ConditionSchema }),
    z.strictObject({
      count: z.strictObject({ tag: IdSchema, gte: z.number().int().min(1) }),
    }),
    z.strictObject({ npc: IdSchema, state: NpcStateSchema }),
    z.strictObject({ level: z.strictObject({ gte: z.number().int().min(1).max(713) }) }),
  ]),
);

/** Referencias que contiene una condición, para comprobar la integridad. */
export interface ConditionRefs {
  nodes: Id[];
  tags: Id[];
  npcs: Id[];
}

export function collectConditionRefs(
  condition: Condition,
  acc: ConditionRefs = { nodes: [], tags: [], npcs: [] },
): ConditionRefs {
  if (typeof condition === "string") {
    acc.nodes.push(condition);
  } else if ("all" in condition) {
    condition.all.forEach((c) => collectConditionRefs(c, acc));
  } else if ("any" in condition) {
    condition.any.forEach((c) => collectConditionRefs(c, acc));
  } else if ("not" in condition) {
    collectConditionRefs(condition.not, acc);
  } else if ("count" in condition) {
    acc.tags.push(condition.count.tag);
  } else if ("npc" in condition) {
    acc.npcs.push(condition.npc);
  }
  return acc;
}
