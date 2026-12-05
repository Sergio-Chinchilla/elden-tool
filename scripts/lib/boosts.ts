/**
 * Qué hechizos potencia cada catalizador (y algún arma), sacado de EquipParamWeapon:
 * las columnas spEffectMsgId0-2 dicen qué línea de efecto muestra el menú del juego.
 * Función pura: recibe el CSV ya leído, para poder testearla.
 */
import type { BoostedSpells, GeneratedItem } from "../../src/model";
import { parseCsv } from "./csv";

/** Id del texto de efecto del juego (WeaponEffect.fmg) → hechizos que potencia. */
export const BOOST_BY_MSG_ID: Record<number, BoostedSpells> = {
  1100: "crystalian-sorcery",
  1101: "gravity-sorcery",
  1102: "thorn-sorcery",
  1103: "death-sorcery",
  1104: "full-moon-sorcery",
  1105: "stonedigger-sorcery",
  1106: "glintblade-sorcery",
  1107: "carian-sword-sorcery",
  1110: "invisibility-sorcery",
  1111: "giants-flame-incantations",
  1112: "fundamentalist-incantations",
  1113: "bestial-incantations",
  1114: "dragon-cult-incantations",
  1115: "dragon-communion-incantations",
  1116: "frenzied-flame-incantations",
  1117: "lava-sorcery",
  1118: "godslayer-incantations",
  1200: "finger-sorcery",
  1201: "miquella-incantations",
  1202: "messmer-flame-incantations",
  1203: "spiral-incantations",
};

/**
 * Subcategoría de hechizo (Magic.subCategory1/2) → familia. Sale de la cadena del juego
 * arma → residentSpEffectId → SpEffectParam.magicSubCategoryChange1 (efectos 1910-1928, 5335200,
 * 5345000-5345200): p. ej. el Sello del exterminador de dioses (1922) potencia la subcategoría 20.
 */
export const GROUP_BY_SUBCATEGORY: Record<number, BoostedSpells> = {
  1: "full-moon-sorcery",
  2: "carian-sword-sorcery",
  3: "glintblade-sorcery",
  4: "stonedigger-sorcery",
  5: "crystalian-sorcery",
  8: "lava-sorcery",
  9: "thorn-sorcery",
  10: "death-sorcery",
  11: "gravity-sorcery",
  12: "invisibility-sorcery",
  16: "finger-sorcery",
  20: "godslayer-incantations",
  21: "giants-flame-incantations",
  22: "dragon-cult-incantations",
  23: "bestial-incantations",
  24: "fundamentalist-incantations",
  25: "dragon-communion-incantations",
  26: "frenzied-flame-incantations",
  33: "messmer-flame-incantations",
  34: "miquella-incantations",
  36: "spiral-incantations",
};

/** Desde 6400 los textos son acumulación de alteración, que ya está en statusBuildup. */
const FIRST_STATUS_MSG_ID = 6400;

/** El CSV escribe "Great Epee" y la calculadora "Great Épée": se comparan sin acentos. */
const plain = (name: string) => name.normalize("NFD").replace(/\p{M}/gu, "");

/**
 * Añade `boosts` a cada objeto según su fila del CSV (primera fila con ese nombre: la versión base,
 * sin afinidad). Lanza un error si aparece un efecto que no está en BOOST_BY_MSG_ID, para revisarlo
 * a mano en vez de perderlo. Devuelve cuántos objetos han recibido algún efecto.
 */
export function addBoosts(items: GeneratedItem[], csv: string): number {
  const rows = parseCsv(csv);
  const msgCols = ["spEffectMsgId0", "spEffectMsgId1", "spEffectMsgId2"];
  if (!rows[0] || !("Name" in rows[0]) || msgCols.some((c) => !(c in rows[0]!))) {
    throw new Error("El CSV no tiene las columnas Name y spEffectMsgId0-2");
  }

  const msgIdsByName = new Map<string, number[]>();
  for (const row of rows) {
    const name = plain(row.Name ?? "");
    if (name && !msgIdsByName.has(name)) {
      msgIdsByName.set(
        name,
        msgCols.map((c) => Number(row[c])).filter((id) => id > 0),
      );
    }
  }

  let count = 0;
  for (const item of items) {
    const boosts: BoostedSpells[] = [];
    for (const msgId of msgIdsByName.get(plain(item.name.en)) ?? []) {
      if (msgId >= FIRST_STATUS_MSG_ID) continue;
      const boost = BOOST_BY_MSG_ID[msgId];
      if (!boost) throw new Error(`${item.name.en}: efecto ${msgId} desconocido, añádelo a BOOST_BY_MSG_ID`);
      boosts.push(boost);
    }
    if (boosts.length > 0) {
      item.boosts = boosts;
      count++;
    }
  }
  return count;
}
