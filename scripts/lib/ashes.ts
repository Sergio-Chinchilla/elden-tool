/**
 * Cenizas de guerra a partir de los parámetros del juego (EquipParamGem + SwordArtsParam).
 * Funciones puras: reciben los CSV y las tablas de nombres ya leídos, para poder testearlas.
 */
import { AFFINITIES, type GeneratedItem } from "../../src/model";
import { parseCsv } from "./csv";
import type { Fmg } from "./names";
import { toId } from "./regulation";

/** Por debajo hay filas de prueba y copias sin nombre en el juego. */
const FIRST_REAL_ID = 10_000;
/** Los ids del DLC empiezan en 200000. */
const FIRST_DLC_ID = 200_000;

/**
 * Columna canMountWep_* → `subtype` del catálogo. Comprobadas con cenizas conocidas
 * (p. ej. Through and Through solo marca BowLarge, y Unsheathe solo katana).
 * No están: SpearLarge, ClossBow, Ballista, Sorcery y Talisman (ninguna ceniza las marca) ni Staff
 * (solo la marca Spinning Weapon y no se ha podido confirmar que el juego deje ponerla en un báculo).
 */
export const SUBTYPE_BY_MOUNT: Record<string, string> = {
  Dagger: "dagger",
  SwordNormal: "straight-sword",
  SwordLarge: "greatsword",
  SwordGigantic: "colossal-sword",
  SaberNormal: "curved-sword",
  SaberLarge: "curved-greatsword",
  katana: "katana",
  SwordDoubleEdge: "twinblade",
  SwordPierce: "thrusting-sword",
  RapierHeavy: "heavy-thrusting-sword",
  AxeNormal: "axe",
  AxeLarge: "greataxe",
  HammerNormal: "hammer",
  HammerLarge: "great-hammer",
  Flail: "flail",
  SpearNormal: "spear",
  SpearHeavy: "great-spear",
  SpearAxe: "halberd",
  Sickle: "reaper",
  Knuckle: "fist",
  Claw: "claw",
  Whip: "whip",
  AxhammerLarge: "colossal-weapon",
  BowSmall: "light-bow",
  BowNormal: "bow",
  BowLarge: "greatbow",
  ShieldSmall: "small-shield",
  ShieldNormal: "medium-shield",
  ShieldLarge: "greatshield",
  Torch: "torch",
  HandToHand: "hand-to-hand",
  PerfumeBottle: "perfume-bottle",
  ThrustingShield: "thrusting-shield",
  ThrowingWeapon: "throwing-blade",
  ReverseHandSword: "backhand-blade",
  LightGreatsword: "light-greatsword",
  GreatKatana: "great-katana",
  BeastClaw: "beast-claw",
};

/** "Ash of War: Kick" → "Kick"; "Cen. de Guerra: Falange…" → "Falange…". */
export const stripAshPrefix = (name: string) =>
  name.replace(/^(Ash of War|Ceniza de Guerra|Cen\. de Guerra):\s*/i, "").trim();

/**
 * Coste de PF de la habilidad: el de L2. En las posturas y los disparos L2 cuesta 0
 * y lo que gasta PF es el ataque que sale después (R1).
 */
function fpCostOf(art: Record<string, string>): number {
  const l2 = Number(art.useMagicPoint_L2);
  return l2 > 0 ? l2 : Math.max(Number(art.useMagicPoint_R1), 0);
}

export function convertAshes(
  gemCsv: string,
  artsCsv: string,
  enNames: Fmg,
  esNames: Fmg,
  /** Ids ya usados: si una ceniza coincide, se le añade "-ash-of-war". */
  takenIds: ReadonlySet<string> = new Set(),
): GeneratedItem[] {
  const gems = parseCsv(gemCsv);
  const columns = ["swordArtsParamId", "defaultWepAttr", ...Object.keys(SUBTYPE_BY_MOUNT).map(mountColumn)];
  const missing = columns.filter((c) => !(c in (gems[0] ?? {})));
  if (missing.length > 0) throw new Error(`EquipParamGem sin las columnas ${missing.join(", ")}`);
  const arts = new Map(parseCsv(artsCsv).map((row) => [row.ID, row]));

  const ashes: GeneratedItem[] = [];
  for (const gem of gems) {
    const id = Number(gem.ID);
    if (id < FIRST_REAL_ID || !gem.Name?.startsWith("Ash of War: ")) continue;
    const mountsOn = Object.entries(SUBTYPE_BY_MOUNT)
      .filter(([column]) => gem[mountColumn(column)] === "1")
      .map(([, subtype]) => subtype);
    if (mountsOn.length === 0) continue;

    const art = arts.get(gem.swordArtsParamId ?? "");
    if (!art) throw new Error(`${gem.Name}: no hay habilidad ${gem.swordArtsParamId}`);
    // El número de afinidad del juego (0 estándar … 12 oculta) sigue el orden de AFFINITIES.
    const affinity = AFFINITIES[Number(gem.defaultWepAttr)];
    if (!affinity) throw new Error(`${gem.Name}: afinidad ${gem.defaultWepAttr} desconocida`);

    const en = stripAshPrefix(enNames[gem.ID!]?.trim() || gem.Name);
    const es = stripAshPrefix(esNames[gem.ID!]?.trim() ?? "");
    ashes.push({
      id: takenIds.has(toId(en)) ? `${toId(en)}-ash-of-war` : toId(en),
      category: "ash-of-war",
      name: es ? { en, es } : { en },
      dlc: id >= FIRST_DLC_ID ? "sote" : "base",
      requirements: {},
      fpCost: fpCostOf(art),
      affinity,
      mountsOn,
    });
  }
  return ashes.sort((a, b) => a.name.en.localeCompare(b.name.en));
}

function mountColumn(column: string): string {
  return `canMountWep_${column}`;
}

/** "Great Epee" (CSV) y "Great Épée" (calculadora) son la misma. */
const plain = (name: string) => name.normalize("NFD").replace(/\p{M}/gu, "");

/**
 * Marca las armas y escudos a los que se les puede poner una ceniza de guerra
 * (EquipParamWeapon.gemMountType = 2). Devuelve cuántos.
 */
export function addTakesAsh(items: GeneratedItem[], weaponCsv: string): number {
  const rows = parseCsv(weaponCsv);
  if (!rows[0] || !("gemMountType" in rows[0])) throw new Error("El CSV no tiene la columna gemMountType");
  const mountable = new Set(rows.filter((r) => r.gemMountType === "2").map((r) => plain(r.Name ?? "")));
  let count = 0;
  for (const item of items) {
    if (!mountable.has(plain(item.name.en))) continue;
    item.takesAsh = true;
    count++;
  }
  return count;
}
