/**
 * Convierte los datos de armas de Elden Ring Weapon Calculator (Tom Clark, MIT)
 * al formato de GeneratedItemSchema (src/model/catalog.ts).
 * Función pura: no lee ni escribe ficheros, para poder testearla.
 */
import type { Affinity, DamageType, GeneratedItem, Grade, Stat, StatusEffect } from "../../src/model";

/** Lo que usamos del fichero regulation-vanilla-*.js (en realidad es JSON). */
export interface RegulationJson {
  scalingTiers: [number, string][];
  reinforceTypes: Record<string, { attack: Record<string, number> }[] | undefined>;
  statusSpEffectParams: Record<string, Record<string, number> | undefined>;
  weapons: RegulationWeapon[];
}

export interface RegulationWeapon {
  weaponName: string;
  /** -1 = arma única (no admite cenizas), 0 = estándar, 1…12 = afinidades. */
  affinityId: number;
  weaponType: number;
  requirements: Partial<Record<Stat, number>>;
  attack: [number, number][];
  attributeScaling: [Stat, number][];
  statusSpEffectParamIds?: number[];
  reinforceTypeId: number;
  sorceryTool?: boolean;
  incantationTool?: boolean;
  paired?: boolean;
  dlc?: boolean;
}

/** Índice = affinityId del juego. */
const AFFINITY_BY_ID: readonly Affinity[] = [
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
];

const DAMAGE_BY_ID: Record<number, DamageType> = {
  0: "physical",
  1: "magic",
  2: "fire",
  3: "lightning",
  4: "holy",
};

const STATUS_BY_ID: Record<number, StatusEffect> = {
  5: "poison",
  6: "rot",
  7: "bleed",
  8: "frost",
  9: "sleep",
  10: "madness",
  11: "death",
};

/** weaponType del juego → subtipo en kebab-case. */
export const SUBTYPE_BY_WEAPON_TYPE: Record<number, string> = {
  1: "dagger",
  3: "straight-sword",
  5: "greatsword",
  7: "colossal-sword",
  9: "curved-sword",
  11: "curved-greatsword",
  13: "katana",
  14: "twinblade",
  15: "thrusting-sword",
  16: "heavy-thrusting-sword",
  17: "axe",
  19: "greataxe",
  21: "hammer",
  23: "great-hammer",
  24: "flail",
  25: "spear",
  28: "great-spear",
  29: "halberd",
  31: "reaper",
  35: "fist",
  37: "claw",
  39: "whip",
  41: "colossal-weapon",
  50: "light-bow",
  51: "bow",
  53: "greatbow",
  55: "crossbow",
  56: "ballista",
  57: "glintstone-staff",
  59: "dual-catalyst",
  61: "sacred-seal",
  65: "small-shield",
  67: "medium-shield",
  69: "greatshield",
  87: "torch",
  88: "hand-to-hand",
  89: "perfume-bottle",
  90: "thrusting-shield",
  91: "throwing-blade",
  92: "backhand-blade",
  93: "light-greatsword",
  94: "great-katana",
  95: "beast-claw",
};

const SHIELD_TYPES = new Set([65, 67, 69, 90]);

/** Registros que no son objetos de verdad. */
const EXCLUDED_NAMES = new Set(["Unarmed"]);

/** "Varré's Bouquet" → "varres-bouquet". */
export function toId(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Letra de escalado: la primera franja cuyo umbral se alcanza (scalingTiers va de S a E). */
export function toGrade(value: number, tiers: [number, string][]): Grade | undefined {
  for (const [threshold, grade] of tiers) if (value >= threshold) return grade as Grade;
  return undefined;
}

function scalingOf(row: RegulationWeapon, tiers: [number, string][]): Partial<Record<Stat, Grade>> {
  const result: Partial<Record<Stat, Grade>> = {};
  for (const [stat, value] of row.attributeScaling) {
    const grade = toGrade(value, tiers);
    if (grade) result[stat] = grade;
  }
  return result;
}

export function convertRegulation(data: RegulationJson): {
  weapons: GeneratedItem[];
  shields: GeneratedItem[];
} {
  // Una fila por arma y afinidad: agrupar por nombre del arma.
  const groups = new Map<string, RegulationWeapon[]>();
  for (const row of data.weapons) {
    if (EXCLUDED_NAMES.has(row.weaponName)) continue;
    const list = groups.get(row.weaponName) ?? [];
    list.push(row);
    groups.set(row.weaponName, list);
  }

  const weapons: GeneratedItem[] = [];
  const shields: GeneratedItem[] = [];

  for (const [name, rows] of groups) {
    const base = rows.find((r) => r.affinityId <= 0);
    if (!base) throw new Error(`${name}: no tiene fila estándar ni única`);
    const subtype = SUBTYPE_BY_WEAPON_TYPE[base.weaponType];
    if (!subtype) throw new Error(`${name}: weaponType desconocido ${base.weaponType}`);

    const category =
      base.sorceryTool || base.incantationTool
        ? "catalyst"
        : SHIELD_TYPES.has(base.weaponType)
          ? "shield"
          : "weapon";
    const reinforce = data.reinforceTypes[String(base.reinforceTypeId)];
    const others = rows.filter((r) => r.affinityId > 0);

    const item: GeneratedItem = {
      id: toId(name),
      category,
      name: { en: name },
      dlc: base.dlc ? "sote" : "base",
      subtype,
      requirements: { ...base.requirements },
      scaling: scalingOf(base, data.scalingTiers),
      canInfuse: base.affinityId === 0 && others.length > 0,
    };

    if (base.paired) item.paired = true;

    if (item.canInfuse) {
      const byAffinity: Partial<Record<Affinity, Partial<Record<Stat, Grade>>>> = {};
      for (const row of [base, ...others]) {
        const affinity = AFFINITY_BY_ID[row.affinityId];
        if (affinity) byAffinity[affinity] = scalingOf(row, data.scalingTiers);
      }
      item.scalingByAffinity = byAffinity;
    }

    // 26 niveles (+0…+25) = piedras de forja normales; 11 (+0…+10) = piedras sombrías.
    if (reinforce?.length === 26) item.upgrade = "smithing";
    else if (reinforce?.length === 11) item.upgrade = "somber";

    // Daño base a +0.
    const multiplier = reinforce?.[0]?.attack ?? {};
    const baseDamage: Partial<Record<DamageType, number>> = {};
    for (const [typeId, value] of base.attack) {
      const type = DAMAGE_BY_ID[typeId];
      if (type) baseDamage[type] = Math.round(value * (multiplier[String(typeId)] ?? 1) * 100) / 100;
    }
    item.baseDamage = baseDamage;

    // Acumulación de estados alterados a +0.
    const buildup: Partial<Record<StatusEffect, number>> = {};
    for (const effectId of base.statusSpEffectParamIds ?? []) {
      if (!effectId) continue;
      for (const [typeId, value] of Object.entries(data.statusSpEffectParams[String(effectId)] ?? {})) {
        const status = STATUS_BY_ID[Number(typeId)];
        if (status) buildup[status] = (buildup[status] ?? 0) + value;
      }
    }
    if (Object.keys(buildup).length > 0) item.statusBuildup = buildup;

    (category === "shield" ? shields : weapons).push(item);
  }

  const byId = (a: GeneratedItem, b: GeneratedItem) => a.id.localeCompare(b.id);
  return { weapons: weapons.sort(byId), shields: shields.sort(byId) };
}
