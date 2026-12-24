/**
 * Etiquetas de builds que se deducen de los datos del juego, para no escribirlas a mano:
 * tipo de daño, alteración, atributo y familia del hechizo. Las temáticas y los casos especiales
 * se siguen poniendo en item-extras.yaml, y se suman a estas.
 */
import type { BoostedSpells, DamageType, GeneratedItem, Grade, Stat, StatusEffect } from "../../src/model";

const BY_DAMAGE: Partial<Record<DamageType, string>> = {
  magic: "magic",
  fire: "fire",
  lightning: "lightning",
  holy: "holy",
};

const BY_STATUS: Record<StatusEffect, string> = {
  bleed: "bleed",
  frost: "frost",
  poison: "poison",
  rot: "scarlet-rot",
  sleep: "sleep",
  madness: "madness",
  death: "death-blight",
};

/** Solo familias en las que todos los hechizos comparten la mecánica o el tema. */
const BY_FAMILY: Partial<Record<BoostedSpells, string[]>> = {
  "crystalian-sorcery": ["magic"],
  "glintblade-sorcery": ["magic"],
  "carian-sword-sorcery": ["magic"],
  "full-moon-sorcery": ["magic"],
  "death-sorcery": ["magic", "death"],
  "lava-sorcery": ["fire"],
  "giants-flame-incantations": ["fire"],
  "godslayer-incantations": ["fire"],
  "messmer-flame-incantations": ["fire"],
  "dragon-cult-incantations": ["lightning"],
  "frenzied-flame-incantations": ["fire", "madness"],
};

const GRADES: Grade[] = ["-", "E", "D", "C", "B", "A", "S"];
const rank = (grade: Grade | undefined) => (grade ? GRADES.indexOf(grade) : 0);

function statTags(item: GeneratedItem): string[] {
  const { requirements, scaling = {} } = item;
  const uses = (stat: Stat) => (requirements[stat] ?? 0) > 0 || rank(scaling[stat]) > 0;
  const tags = (["int", "fai", "arc"] as const).filter(uses).map((s) => `stat-${s}`);
  // Casi todas las armas piden algo de FUE y DES: solo cuenta el atributo que mejor escala de los dos.
  const str = rank(scaling.str);
  const dex = rank(scaling.dex);
  if (str > 0 && str >= dex) tags.push("stat-str");
  if (dex > 0 && dex >= str) tags.push("stat-dex");
  return tags;
}

export function autoTags(item: GeneratedItem): string[] {
  const tags = new Set<string>();
  for (const [type, value] of Object.entries(item.baseDamage ?? {})) {
    const tag = BY_DAMAGE[type as DamageType];
    if (tag && value > 0) tags.add(tag);
  }
  for (const [status, value] of Object.entries(item.statusBuildup ?? {}))
    if (value > 0) tags.add(BY_STATUS[status as StatusEffect]);
  for (const family of item.groups ?? []) for (const tag of BY_FAMILY[family] ?? []) tags.add(tag);
  for (const tag of statTags(item)) tags.add(tag);
  return [...tags];
}
