/**
 * Convierte una condición (requires, lostIf…) en frases para mostrarla en la web.
 * Función pura: devuelve claves de traducción y parámetros; el componente las traduce.
 */
import type { Check, Condition, ConditionGroupItem, ConditionMode } from "../model";
import type { MessageKey } from "../i18n/translate";

export interface ConditionLine {
  key: MessageKey;
  params: Record<string, string | number>;
}

export interface DescribedCondition {
  mode: ConditionMode;
  items: (ConditionLine | DescribedCondition)[];
}

/** Nombre de un registro por su id (boss, zona, evento, objeto clave, paso, NPC o etiqueta). */
export type NameOf = (id: string) => string;

function describeCheck(check: Check, nameOf: NameOf, countOf?: CountOf): ConditionLine {
  switch (check.type) {
    case "boss":
      return { key: `condition.boss.${check.state}` as MessageKey, params: { name: nameOf(check.boss) } };
    case "zone":
      return { key: `condition.zone.${check.state}` as MessageKey, params: { name: nameOf(check.zone) } };
    case "event":
      return { key: `condition.event.${check.state}` as MessageKey, params: { name: nameOf(check.event) } };
    case "item":
      return { key: `condition.item.${check.state}` as MessageKey, params: { name: nameOf(check.item) } };
    case "quest-step":
      return {
        key: `condition.quest-step.${check.state}` as MessageKey,
        params: { name: nameOf(check.step) },
      };
    case "npc":
      return { key: `condition.npc.${check.state}` as MessageKey, params: { name: nameOf(check.npc) } };
    case "count":
      return countOf
        ? {
            key: "condition.countHave",
            params: { name: nameOf(check.tag), count: check.gte, have: countOf(check.tag) },
          }
        : { key: "condition.count", params: { name: nameOf(check.tag), count: check.gte } };
    case "level":
      return { key: "condition.level", params: { level: check.gte } };
  }
}

/** Cuántos nodos con esa etiqueta se llevan completados. */
export type CountOf = (tag: string) => number;

export function describeCondition(
  condition: Condition,
  nameOf: NameOf,
  countOf?: CountOf,
): DescribedCondition {
  return {
    mode: condition.mode,
    items: condition.conditions.map((c) =>
      c.type === "group"
        ? describeCondition(c as ConditionGroupItem, nameOf, countOf)
        : describeCheck(c, nameOf, countOf),
    ),
  };
}

export function isGroup(item: ConditionLine | DescribedCondition): item is DescribedCondition {
  return "items" in item;
}
