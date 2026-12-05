/**
 * Claves de traducción de los valores del catálogo (subtipos, atributos, afinidades…).
 * Los textos están en data/i18n/*.json; tests/catalog-labels.test.ts comprueba que existan todas.
 */
import type { MessageKey } from "../i18n/translate";

export type LabelGroup =
  | "subtype"
  | "stat"
  | "affinity"
  | "damage"
  | "status"
  | "boost"
  | "family"
  | "spellKind"
  | "category"
  | "upgrade"
  | "dlc"
  | "sort";

export function labelKey(group: LabelGroup, value: string): MessageKey {
  return `catalog.${group}.${value}` as MessageKey;
}
