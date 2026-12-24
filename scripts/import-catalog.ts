/**
 * Importa el catálogo de armas, escudos y catalizadores desde
 * Elden Ring Weapon Calculator (https://github.com/ThomasJClark/elden-ring-weapon-calculator, MIT)
 * y lo escribe en data/generated/weapons.json y shields.json.
 * Las cenizas de guerra (EquipParamGem + SwordArtsParam → ashes-of-war.json) salen de los mismos parámetros.
 * Los nombres en español salen de los textos del juego extraídos en
 * https://github.com/elden-ring-data/msg (WeaponName.fmg y GoodsName.fmg, juego base: el DLC queda en inglés).
 * Qué hechizos potencia cada catalizador (EquipParamWeapon) y las hechicerías y encantamientos
 * (EquipParamGoods + Magic → sorceries.json, incantations.json) salen de los parámetros del juego
 * (regulación 1.17.3), exportados con Smithbox en https://github.com/pwalk0119/tarnishedbot.
 *
 * Uso: npm run data:import
 * La versión de los datos está fijada en SOURCE_COMMIT: para actualizar, cambiar el commit
 * (y el nombre del fichero si cambia la versión del juego), ejecutar y revisar el diff.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { GeneratedItemSchema } from "../src/model";
import { GENERATED_DIR, ROOT } from "./lib/data";
import { addTakesAsh, convertAshes } from "./lib/ashes";
import { addBoosts } from "./lib/boosts";
import { addSpanishNames, type Fmg } from "./lib/names";
import { addExtraSpanishNames } from "./lib/names-es-extra";
import { convertRegulation, type RegulationJson } from "./lib/regulation";
import { convertSpells } from "./lib/spells";

const SOURCE_COMMIT = "3539d87e446f3b9d5b94157f8a2023e28ffea7d2";
const SOURCE_FILE = "regulation-vanilla-v1.17.js";
const SOURCE_URL = `https://raw.githubusercontent.com/ThomasJClark/elden-ring-weapon-calculator/${SOURCE_COMMIT}/public/${SOURCE_FILE}`;

const MSG_COMMIT = "4bbba478e478e9018d0293e0b18cd8cf706199e9";
const msgUrl = (lang: string) =>
  `https://raw.githubusercontent.com/elden-ring-data/msg/${MSG_COMMIT}/${lang}/item.msgbnd.dcx.json`;

const PARAMS_COMMIT = "14f0744d2f3a2e5ce67f50cdeada4fbf44f5073d";
const paramsUrl = (param: string) =>
  `https://raw.githubusercontent.com/pwalk0119/tarnishedbot/${PARAMS_COMMIT}/data/processed/${param}.csv`;

const RAW_DIR = join(ROOT, "data", "raw");
const rawPath = join(RAW_DIR, `${SOURCE_COMMIT.slice(0, 7)}-${SOURCE_FILE.replace(/\.js$/, ".json")}`);
const msgPath = (lang: string) => join(RAW_DIR, `${MSG_COMMIT.slice(0, 7)}-msg-${lang}-item.json`);
const paramsPath = (param: string) => join(RAW_DIR, `${PARAMS_COMMIT.slice(0, 7)}-${param}.csv`);

/** Descarga `url` en `path` si aún no está en data/raw, y devuelve el texto. */
async function readOrDownload(url: string, path: string): Promise<string> {
  if (!existsSync(path)) {
    console.log(`Descargando ${url}…`);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Descarga fallida: HTTP ${response.status}`);
    mkdirSync(RAW_DIR, { recursive: true });
    writeFileSync(path, await response.text());
  }
  return readFileSync(path, "utf8");
}

/** Un parámetro del juego exportado a CSV (EquipParamWeapon, Magic…). */
const params = (param: string) => readOrDownload(paramsUrl(param), paramsPath(param));

/** Una tabla de textos de un idioma (WeaponName.fmg, GoodsName.fmg…): el fichero agrupa varias por ruta. */
async function msgTable(lang: string, table: string): Promise<Fmg> {
  const bundle = JSON.parse(await readOrDownload(msgUrl(lang), msgPath(lang))) as Record<string, Fmg>;
  const entry = Object.entries(bundle).find(([file]) => file.endsWith(`\\${table}`));
  if (!entry) throw new Error(`No hay ${table} en ${lang}`);
  return entry[1];
}

async function main() {
  const raw = JSON.parse(await readOrDownload(SOURCE_URL, rawPath)) as RegulationJson;
  const { weapons, shields } = convertRegulation(raw);

  const [en, es] = await Promise.all([
    msgTable("engus", "WeaponName.fmg"),
    msgTable("spaes", "WeaponName.fmg"),
  ]);
  const named = addSpanishNames([...weapons, ...shields], en, es);
  const boosted = addBoosts([...weapons, ...shields], await params("EquipParamWeapon"));

  const [goodsEn, goodsEs] = await Promise.all([
    msgTable("engus", "GoodsName.fmg"),
    msgTable("spaes", "GoodsName.fmg"),
  ]);
  const { sorceries, incantations } = convertSpells(
    await params("EquipParamGoods"),
    await params("Magic"),
    goodsEn,
    goodsEs,
    new Set([...weapons, ...shields].map((i) => i.id)),
  );

  // Nombres que no están en los textos del juego base (DLC y parches).
  const extraNamed = addExtraSpanishNames([...weapons, ...shields, ...sorceries, ...incantations]);

  const [gemEn, gemEs] = await Promise.all([
    msgTable("engus", "GemName.fmg"),
    msgTable("spaes", "GemName.fmg"),
  ]);
  const ashes = convertAshes(
    await params("EquipParamGem"),
    await params("SwordArtsParam"),
    gemEn,
    gemEs,
    new Set([...weapons, ...shields, ...sorceries, ...incantations].map((i) => i.id)),
  );
  const takesAsh = addTakesAsh([...weapons, ...shields], await params("EquipParamWeapon"));

  // Validar antes de escribir: si algo no cumple el esquema, no se toca data/generated.
  const files = { weapons, shields, sorceries, incantations, "ashes-of-war": ashes };
  for (const list of Object.values(files)) z.array(GeneratedItemSchema).parse(list);

  mkdirSync(GENERATED_DIR, { recursive: true });
  for (const [name, list] of Object.entries(files)) {
    writeFileSync(join(GENERATED_DIR, `${name}.json`), JSON.stringify(list, null, 2) + "\n");
  }

  const catalysts = weapons.filter((w) => w.category === "catalyst").length;
  console.log(
    `✔ ${weapons.length} armas (de ellas ${catalysts} catalizadores) y ${shields.length} escudos importados`,
  );
  console.log(
    `  ${named} con nombre oficial en español (el resto, en inglés); +${extraNamed} del DLC y parches`,
  );
  console.log(`  ${boosted} potencian algún tipo de hechizo`);
  console.log(`✔ ${sorceries.length} hechicerías y ${incantations.length} encantamientos importados`);
  console.log(`✔ ${ashes.length} cenizas de guerra; ${takesAsh} armas y escudos las admiten`);
}

main().catch((e: unknown) => {
  console.error(`✖ ${(e as Error).message}`);
  process.exit(1);
});
