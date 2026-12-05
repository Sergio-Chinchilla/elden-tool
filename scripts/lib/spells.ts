/**
 * Hechicerías y encantamientos a partir de los parámetros del juego (EquipParamGoods + Magic).
 * Función pura: recibe los CSV y las tablas de nombres ya leídos, para poder testearla.
 */
import type { BoostedSpells, GeneratedItem, Stat } from "../../src/model";
import { GROUP_BY_SUBCATEGORY } from "./boosts";
import { parseCsv } from "./csv";
import type { Fmg } from "./names";
import { toId } from "./regulation";

/** Los ids del DLC empiezan en 2000000. */
const FIRST_DLC_ID = 2_000_000;

/** Magic.ezStateBehaviorType: con qué se lanza (0 bastón, 1 sello). */
const KIND_BY_BEHAVIOR: Record<string, "sorcery" | "incantation"> = { "0": "sorcery", "1": "incantation" };

const REQUIREMENT_COLUMNS: [string, Stat][] = [
  ["requirementIntellect", "int"],
  ["requirementFaith", "fai"],
  ["requirementLuck", "arc"],
];

/** Quita el prefijo de Smithbox: "[Sorcery] Comet" → "Comet". */
const stripPrefix = (name: string) => name.replace(/^\[[^\]]+\]\s*/, "");

/**
 * Un objeto es un hechizo del jugador si su fila de EquipParamGoods se llama "[Sorcery] …" o
 * "[Incantation] …" y existe una fila de Magic con el mismo id (las "[NPC: …]" quedan fuera).
 * Nombre inglés: el texto oficial del juego (GoodsName) si está; si no (DLC), el de Smithbox.
 */
export function convertSpells(
  goodsCsv: string,
  magicCsv: string,
  enNames: Fmg,
  esNames: Fmg,
  /** Ids ya usados (armas, escudos): si un hechizo coincide, se le añade su tipo ("beast-claw-incantation"). */
  takenIds: ReadonlySet<string> = new Set(),
): { sorceries: GeneratedItem[]; incantations: GeneratedItem[] } {
  const magicById = new Map(parseCsv(magicCsv).map((row) => [row.ID, row]));
  const sorceries: GeneratedItem[] = [];
  const incantations: GeneratedItem[] = [];

  for (const goods of parseCsv(goodsCsv)) {
    if (!/^\[(Sorcery|Incantation)\] /.test(goods.Name ?? "")) continue;
    const id = goods.ID ?? "";
    const magic = magicById.get(id);
    if (!magic) continue;
    const category = KIND_BY_BEHAVIOR[magic.ezStateBehaviorType ?? ""];
    if (!category)
      throw new Error(`${goods.Name}: tipo de lanzamiento ${magic.ezStateBehaviorType} desconocido`);

    const dlc = Number(id) >= FIRST_DLC_ID;
    const en = enNames[id]?.trim() || stripPrefix(goods.Name ?? "");
    const es = esNames[id]?.trim();

    const requirements: Partial<Record<Stat, number>> = {};
    for (const [column, stat] of REQUIREMENT_COLUMNS) {
      const value = Number(magic[column]);
      if (value > 0) requirements[stat] = value;
    }
    const groups = [magic.subCategory1, magic.subCategory2]
      .map((sub) => GROUP_BY_SUBCATEGORY[Number(sub)])
      .filter((g): g is BoostedSpells => Boolean(g));

    const spell: GeneratedItem = {
      id: takenIds.has(toId(en)) ? `${toId(en)}-${category}` : toId(en),
      category,
      name: es ? { en, es } : { en },
      dlc: dlc ? "sote" : "base",
      requirements,
      fpCost: Number(magic.mp),
      slots: Number(magic.slotLength),
    };
    if (groups.length > 0) spell.groups = [...new Set(groups)];
    (category === "sorcery" ? sorceries : incantations).push(spell);
  }

  const byName = (a: GeneratedItem, b: GeneratedItem) => a.name.en.localeCompare(b.name.en);
  return { sorceries: sorceries.sort(byName), incantations: incantations.sort(byName) };
}
