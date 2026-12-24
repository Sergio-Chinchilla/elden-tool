/**
 * Importa las ubicaciones del mapa: gracias, bosses y dónde se consigue cada objeto del catálogo.
 * Escribe data/generated/graces.json, boss-markers.json, item-locations.json y collectibles.json.
 *
 * Uso: npm run data:locations  (después de data:import, porque cruza con el catálogo)
 *   - Posiciones: elden-ring-compass, que las extrae de los ficheros del juego.
 *   - Lotes, tiendas y NPC: los mismos parámetros que usa import-catalog.ts.
 *   - Nombres en español: textos oficiales del juego (NpcName.fmg y PlaceName.fmg).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { BossMarkerSchema, CollectibleSchema, GraceSchema, ItemLocationsSchema } from "../src/model";
import { parseCsv } from "./lib/csv";
import { convertCollectibles } from "./lib/collectibles";
import { GENERATED_DIR, ROOT, loadCurated, loadGenerated } from "./lib/data";
import { convertLocations, parseCompassList, type RawPlacement } from "./lib/locations";
import type { Fmg } from "./lib/names";

const COMPASS_COMMIT = "43ea2265e0fc4afdbba4443eb3c21d2eec8c0556";
const MSG_COMMIT = "4bbba478e478e9018d0293e0b18cd8cf706199e9";
const PARAMS_COMMIT = "14f0744d2f3a2e5ce67f50cdeada4fbf44f5073d";

const GITHUB = "https://raw.githubusercontent.com";
const RAW_DIR = join(ROOT, "data", "raw");

/** Descarga `url` en data/raw/`file` si aún no está, y devuelve el texto. */
async function readOrDownload(url: string, file: string): Promise<string> {
  const path = join(RAW_DIR, file);
  if (!existsSync(path)) {
    console.log(`Descargando ${url}…`);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Descarga fallida (${file}): HTTP ${response.status}`);
    mkdirSync(RAW_DIR, { recursive: true });
    writeFileSync(path, await response.text());
  }
  return readFileSync(path, "utf8");
}

// Se guarda como .txt para que ESLint y TypeScript no intenten analizarlo.
async function compass<T>(name: string): Promise<T[]> {
  const url = `${GITHUB}/EthanShoeDev/elden-ring-compass/${COMPASS_COMMIT}/packages/data/src/generated/${name}.ts`;
  return parseCompassList<T>(await readOrDownload(url, `${COMPASS_COMMIT.slice(0, 7)}-${name}.ts.txt`));
}

async function params(name: string) {
  const url = `${GITHUB}/pwalk0119/tarnishedbot/${PARAMS_COMMIT}/data/processed/${name}.csv`;
  return parseCsv(await readOrDownload(url, `${PARAMS_COMMIT.slice(0, 7)}-${name}.csv`));
}

async function texts(lang: string): Promise<(table: string) => Fmg> {
  const url = `${GITHUB}/elden-ring-data/msg/${MSG_COMMIT}/${lang}/item.msgbnd.dcx.json`;
  const text = await readOrDownload(url, `${MSG_COMMIT.slice(0, 7)}-msg-${lang}-item.json`);
  const bundle = JSON.parse(text) as Record<string, Fmg>;
  return (table) => {
    const entry = Object.entries(bundle).find(([file]) => file.endsWith(`\\${table}`));
    if (!entry) throw new Error(`No hay ${table} en ${lang}`);
    return entry[1];
  };
}

/**
 * Nombres ingleses de armas y hechizos por id del juego. Salen de EquipParam* porque incluye el DLC
 * (los textos del juego que usamos, no). Los hechizos y las cenizas llevan un prefijo: "[Sorcery] Comet" → "Comet".
 */
const namesById = (rows: Record<string, string>[]): Fmg =>
  Object.fromEntries(
    rows.map((r) => [r.ID ?? "", (r.Name ?? "").replace(/^(\[(Sorcery|Incantation)\]|Ash of War:)\s*/, "")]),
  );

async function main() {
  const { data, errors } = loadGenerated();
  if (errors.length > 0) throw new Error("data/generated no es válido: ejecuta npm run data:validate");
  const items = Object.values(data).flat();

  const [en, es] = await Promise.all([texts("engus"), texts("spaes")]);
  const pair = (table: string) => ({ en: en(table), es: es(table) });

  const placements = await compass<RawPlacement>("placements");
  const mapLots = await params("ItemLotParam_map");
  const enemyLots = await params("ItemLotParam_enemy");

  const result = convertLocations(
    {
      placements,
      markers: await compass("markers"),
      graces: await compass("graces"),
      bosses: await compass("bosses"),
      conv: await compass("world-map-legacy-conv"),
      mapLots,
      enemyLots,
      shops: await params("ShopLineupParam"),
      npcs: await params("NpcParam"),
      weaponNames: namesById(await params("EquipParamWeapon")),
      goodsNames: namesById(await params("EquipParamGoods")),
      gemNames: namesById(await params("EquipParamGem")),
      npcNames: pair("NpcName.fmg"),
      placeNames: pair("PlaceName.fmg"),
    },
    items,
  );

  // Semillas y lágrimas: nodos de progreso, con la zona sacada de los datos curados.
  const curated = loadCurated();
  if (curated.errors.length > 0) throw new Error("data/curated no es válido: ejecuta npm run data:validate");
  const seeds = convertCollectibles({
    mapLots,
    enemyLots,
    placements,
    locate: result.locate,
    withGrace: result.withGrace,
    graces: result.graces,
    markers: result.bossMarkers,
    bosses: curated.data.bosses,
    zones: curated.data.zones,
  });
  z.array(CollectibleSchema).parse(seeds.collectibles);

  // Validar antes de escribir: si algo no cumple el esquema, no se toca data/generated.
  z.array(GraceSchema).parse(result.graces);
  z.array(BossMarkerSchema).parse(result.bossMarkers);
  z.array(ItemLocationsSchema).parse(result.locations);
  const write = (name: string, list: unknown[]) =>
    // Una línea por registro: ocupa poco y el diff sigue siendo legible.
    writeFileSync(
      join(GENERATED_DIR, `${name}.json`),
      `[\n${list.map((r) => JSON.stringify(r)).join(",\n")}\n]\n`,
    );
  write("graces", result.graces);
  write("boss-markers", result.bossMarkers);
  write("item-locations", result.locations);
  write("collectibles", seeds.collectibles);

  const located = new Set(result.locations.map((l) => l.id));
  console.log(`✔ ${result.graces.length} gracias y ${result.bossMarkers.length} bosses con posición`);
  for (const dlc of ["base", "sote"] as const) {
    const all = items.filter((i) => i.dlc === dlc);
    const missing = all.filter((i) => !located.has(i.id));
    console.log(`✔ ${dlc}: ${all.length - missing.length} de ${all.length} objetos con ubicación`);
    if (missing.length > 0) console.log(`  sin ubicación: ${missing.map((i) => i.name.en).join(", ")}`);
  }
  console.log(
    `✔ ${seeds.collectibles.length} semillas y lágrimas (${seeds.excluded.length} lotes excluidos)`,
  );
  if (seeds.unknown.length > 0) console.log(`  lotes sin posición: ${seeds.unknown.join(", ")}`);
  if (result.unknownSellers.length > 0) {
    console.log(`  vendedores sin posición: ${result.unknownSellers.join(", ")}`);
  }
}

main().catch((e: unknown) => {
  console.error(`✖ ${(e as Error).message}`);
  process.exit(1);
});
