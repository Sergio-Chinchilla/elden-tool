import { z } from "zod";
import { IdSchema, NpcStateSchema } from "./common";

/**
 * Condiciones: describen requisitos (`requires`), bloqueos (`lostIf`, `failsIf`, `blockedIf`)
 * y lo que hay que evitar en los finales.
 *
 * Están pensadas para editarse con desplegables (editor visual en /admin):
 * una condición es un GRUPO (`mode` + lista de `conditions`), y cada elemento de la lista es una
 * COMPROBACIÓN con un `type` que decide qué otros campos tiene.
 *
 *   lostIf:
 *     mode: any                # basta con que se cumpla una
 *     conditions:
 *       - type: boss
 *         boss: radahn
 *         state: defeated
 *       - type: npc
 *         npc: ranni
 *         state: dead
 *
 * Tipos de comprobación (sacados de cómo cambian las misiones y el mundo en el juego):
 *   boss        boss derrotado o todavía no             → matar a Radahn bloquea cosas
 *   zone        zona alcanzada o todavía no             → llegar a la Meseta Altus adelanta misiones
 *   event       evento ocurrido o no                    → quemar el Árbol, el Festival de Radahn
 *   item        objeto clave conseguido o no            → tener el Medallón de Dectus
 *   quest-step  paso de misión hecho o no               → hablar, dar o usar un objeto, elegir en un diálogo
 *   npc         estado de un NPC                        → vivo, hostil, muerto, misión completada o fallida
 *   count       N nodos completados con una etiqueta    → 2 Grandes Runas
 *   level       nivel mínimo del personaje
 *   group       subgrupo con su propio `mode`           → (A y B) o C
 */

export const CONDITION_MODES = ["all", "any"] as const;
export const ConditionModeSchema = z.enum(CONDITION_MODES);
export type ConditionMode = z.infer<typeof ConditionModeSchema>;

/** Estados posibles de cada tipo de nodo, en positivo y en negativo. */
export const BOSS_STATES = ["defeated", "alive"] as const;
export const ZONE_STATES = ["reached", "not-reached"] as const;
export const EVENT_STATES = ["happened", "not-happened"] as const;
export const ITEM_STATES = ["obtained", "not-obtained"] as const;
export const QUEST_STEP_STATES = ["done", "not-done"] as const;

/** Los estados "positivos" son los que equivalen a "el nodo está completado". */
export const POSITIVE_STATES = ["defeated", "reached", "happened", "obtained", "done"] as const;

export const BossCheckSchema = z.strictObject({
  type: z.literal("boss"),
  boss: IdSchema,
  state: z.enum(BOSS_STATES),
});

export const ZoneCheckSchema = z.strictObject({
  type: z.literal("zone"),
  zone: IdSchema,
  state: z.enum(ZONE_STATES),
});

export const EventCheckSchema = z.strictObject({
  type: z.literal("event"),
  event: IdSchema,
  state: z.enum(EVENT_STATES),
});

export const ItemCheckSchema = z.strictObject({
  type: z.literal("item"),
  item: IdSchema,
  state: z.enum(ITEM_STATES),
});

export const QuestStepCheckSchema = z.strictObject({
  type: z.literal("quest-step"),
  step: IdSchema,
  state: z.enum(QUEST_STEP_STATES),
});

export const NpcCheckSchema = z.strictObject({
  type: z.literal("npc"),
  npc: IdSchema,
  state: NpcStateSchema,
});

export const CountCheckSchema = z.strictObject({
  type: z.literal("count"),
  tag: IdSchema,
  gte: z.number().int().min(1),
});

export const LevelCheckSchema = z.strictObject({
  type: z.literal("level"),
  gte: z.number().int().min(1).max(713),
});

/** Una comprobación suelta (todo lo que no es un subgrupo). */
export const CheckSchema = z.discriminatedUnion("type", [
  BossCheckSchema,
  ZoneCheckSchema,
  EventCheckSchema,
  ItemCheckSchema,
  QuestStepCheckSchema,
  NpcCheckSchema,
  CountCheckSchema,
  LevelCheckSchema,
]);
export type Check = z.infer<typeof CheckSchema>;
export type CheckType = Check["type"];

/** Grupo de condiciones. Es el valor de `requires`, `lostIf`, `failsIf`, `blockedIf`… */
export interface Condition {
  mode: ConditionMode;
  conditions: (Check | ConditionGroupItem)[];
}

/** Un subgrupo dentro de la lista: igual que un grupo, con `type: group`. */
export interface ConditionGroupItem extends Condition {
  type: "group";
}

export const ConditionGroupItemSchema: z.ZodType<ConditionGroupItem> = z.lazy(() =>
  z.strictObject({
    type: z.literal("group"),
    mode: ConditionModeSchema,
    conditions: z.array(z.union([CheckSchema, ConditionGroupItemSchema])).min(1),
  }),
);

export const ConditionSchema: z.ZodType<Condition> = z.strictObject({
  mode: ConditionModeSchema,
  conditions: z.array(z.union([CheckSchema, ConditionGroupItemSchema])).min(1),
});

/** Tipo de registro al que apunta cada referencia, para comprobar la integridad. */
export type ConditionRefKind = "boss" | "zone" | "event" | "key-item" | "quest-step" | "npc" | "tag";

export interface ConditionRef {
  kind: ConditionRefKind;
  id: string;
  /** true si la comprobación significa "este nodo está completado" (sirve para detectar ciclos). */
  positive: boolean;
}

function checkRef(check: Check): ConditionRef | null {
  const positive = (state: string) => (POSITIVE_STATES as readonly string[]).includes(state);
  switch (check.type) {
    case "boss":
      return { kind: "boss", id: check.boss, positive: positive(check.state) };
    case "zone":
      return { kind: "zone", id: check.zone, positive: positive(check.state) };
    case "event":
      return { kind: "event", id: check.event, positive: positive(check.state) };
    case "item":
      return { kind: "key-item", id: check.item, positive: positive(check.state) };
    case "quest-step":
      return { kind: "quest-step", id: check.step, positive: positive(check.state) };
    case "npc":
      return { kind: "npc", id: check.npc, positive: false };
    case "count":
      return { kind: "tag", id: check.tag, positive: false };
    case "level":
      return null;
  }
}

/** Todas las referencias de una condición, recorriendo los subgrupos. */
export function collectConditionRefs(condition: Condition | undefined): ConditionRef[] {
  if (!condition) return [];
  return condition.conditions.flatMap((item) => {
    if (item.type === "group") return collectConditionRefs(item);
    const ref = checkRef(item);
    return ref ? [ref] : [];
  });
}

/**
 * Si la condición es "un único nodo completado" (modo `all` con una sola comprobación positiva),
 * devuelve su id. Se usa para deducir: si el usuario marca un nodo, su requisito simple también
 * se da por hecho (marcar la Gran Runa de Godrick implica haber derrotado a Godrick).
 */
export function simpleRequirement(condition: Condition | undefined): string | null {
  if (!condition || condition.mode !== "all" || condition.conditions.length !== 1) return null;
  const [only] = condition.conditions;
  if (!only || only.type === "group") return null;
  const ref = checkRef(only);
  return ref && ref.positive ? ref.id : null;
}
