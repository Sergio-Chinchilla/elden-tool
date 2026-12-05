# TAREA-007 · Importar hechizos y encantamientos

Estado: hecha (2026-12-05). Ya cubierta por el commit c6398f8 con otro diseño (`groups`, `GROUP_BY_SUBCATEGORY`, `convertSpells(goodsCsv, magicCsv…)`); este fichero NO se aplicó tal cual.
Depende de: **TAREA-006** (toca `WeaponsPage.tsx` y `filter.ts` tal como quedan tras ella). Prepara la **TAREA-008** (tarjetas).

## Objetivo

`npm run data:import` genera también `data/generated/sorceries.json` (**84 hechizos**) y `data/generated/incantations.json` (**129 encantamientos**). De cada uno guarda:
- el nombre oficial en inglés y en español (171 tienen nombre en español; los 42 del DLC quedan en inglés, como ya pasa con las armas);
- los requisitos de INT, FE y ARC, el coste de PF y los huecos de memoria;
- y **`spellFamilies`**: las familias a las que pertenece (cristal, gravedad, llama de los gigantes…). Son las mismas 21 familias que ya usa `boosts` en los catalizadores. Así se puede saber qué hechizos potencia cada catalizador y qué catalizadores potencian cada hechizo.

La página «Armes» sigue mostrando solo armas, catalizadores y escudos. Los hechizos tendrán su ficha en la TAREA-008.

Ya está probada en una copia exacta del repositorio con la TAREA-006 aplicada: la importación da esos números, `npm run data:validate` da `sorceries: 84, incantations: 129` y pasan los 88 tests y el build.

## Contexto

- **De dónde salen los datos** (todo del mismo repositorio y commit que ya usa `import-catalog.ts` para `EquipParamWeapon`, pwalk0119/tarnishedbot `14f0744`, y del volcado de textos elden-ring-data/msg `4bbba47`):
  - `Magic.csv` tiene una fila por hechizo con `mp` (PF), `slotLength` (huecos), `requirementIntellect`, `requirementFaith` y `requirementLuck` (arcano), y `subCategory1`/`subCategory2`, que son **la familia**. El nombre de la columna `Name` es interno y lleva prefijo («[Sorcery] Comet»). Las filas «[NPC…]» son de enemigos.
  - `EquipParamGoods.csv`: los hechizos son también objetos, con el mismo id. Su `goodsType` dice qué son: 5 y 17 = hechizo (de ataque y de apoyo), 16 y 18 = encantamiento, cualquier otro = no es del jugador. **Es la fuente fiable del tipo**: el prefijo del nombre interno a veces engaña (los «Golden Arcs» del DLC dicen «[Sorcery]» pero son encantamientos).
  - `GoodsName.fmg` (dentro de `item.msgbnd.dcx.json`, en `engus` y `spaes`) da el nombre oficial con el mismo id. Para el DLC no hay textos en ese volcado, así que se usa el nombre interno sin el prefijo.
- **Cómo se sabe la familia que potencia cada catalizador.** Cada catalizador tiene un `residentSpEffectId` en `EquipParamWeapon`, que apunta a una fila de `SpEffectParam` cuyo `magicSubCategoryChange1` es la subcategoría que potencia (por ejemplo, Bastón de cristal → 1914 → 5). Se comprobó para los 22 catalizadores y el resultado está fijado en la tabla `SUBCATEGORY_BY_FAMILY`.
  - Un test comprueba que la tabla cubre las 21 familias de `BOOSTED_SPELLS`.
  - Los datos del juego mandan aunque alguna wiki diga otra cosa. Por ejemplo, según el juego, el Bastón de cristal potencia Cristal devastador, Liberación de cristal y Torrente de cristal, pero no la Andanada de cristal.
- **Id repetido:** el encantamiento «Beast Claw» se llama igual que un arma del DLC. Los ids son únicos en todo el proyecto, así que el hechizo pasa a ser `beast-claw-incantation`. La regla general: si el id ya lo usa un arma o escudo, se le añade el tipo detrás.
- `GENERATED_COLLECTIONS` (`src/model/collections.ts`) ya incluye `sorceries` e `incantations`, y `build-data.ts` ya junta todo lo de `data/generated` en `items`: no hay que tocarlos.
- Los nombres de columnas de `Magic.csv` pueden llevar comas dentro de comillas («"[Incantation] O, Flame!"»). Por eso se añade un lector de CSV de verdad (`scripts/lib/csv.ts`); el `split(",")` de `boosts.ts` no serviría aquí.

## Fuera de alcance

- Fichas y tarjetas de hechizos en la web (TAREA-008).
- Cenizas de guerra, descripciones de los hechizos (son textos del juego con derechos; no se copian) e imágenes.
- No cambiar cómo se importan armas y escudos: `weapons.json` y `shields.json` deben salir idénticos.

## Pasos

### 1. `scripts/lib/csv.ts` (nuevo)

```ts
/**
 * Lector mínimo de CSV (RFC 4180): comas como separador y comillas dobles para los campos
 * que contienen comas o comillas ("O, Flame!"). Devuelve una fila por objeto, con la cabecera como claves.
 */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  const [header = [], ...body] = rows.filter((r) => r.some((cell) => cell !== ""));
  return body.map((cells) => Object.fromEntries(header.map((name, i) => [name, cells[i] ?? ""])));
}
```

### 2. `scripts/lib/spells.ts` (nuevo)

```ts
/**
 * Hechizos y encantamientos, sacados de los parámetros del juego:
 *   - Magic.csv: coste de PF, huecos de memoria, requisitos y subcategorías (la «familia» del hechizo).
 *   - EquipParamGoods.csv: qué filas son hechizos que el jugador puede tener (goodsType).
 *   - GoodsName.fmg: nombre oficial en inglés y español (mismo id que el hechizo).
 * Función pura: recibe los ficheros ya leídos, para poder testearla.
 */
import type { BoostedSpells, GeneratedItem, Stat } from "../../src/model";
import type { Fmg } from "./names";
import { toId } from "./regulation";

/**
 * Subcategoría de Magic (subCategory1/subCategory2) que potencia cada familia.
 * Sale de los catalizadores: su residentSpEffectId apunta a una fila de SpEffectParam cuyo
 * magicSubCategoryChange1 es este número (por ejemplo, Bastón de cristal → 1914 → 5).
 */
export const SUBCATEGORY_BY_FAMILY: Record<BoostedSpells, number> = {
  "full-moon-sorcery": 1,
  "carian-sword-sorcery": 2,
  "glintblade-sorcery": 3,
  "stonedigger-sorcery": 4,
  "crystalian-sorcery": 5,
  "lava-sorcery": 8,
  "thorn-sorcery": 9,
  "death-sorcery": 10,
  "gravity-sorcery": 11,
  "invisibility-sorcery": 12,
  "finger-sorcery": 16,
  "godslayer-incantations": 20,
  "giants-flame-incantations": 21,
  "dragon-cult-incantations": 22,
  "bestial-incantations": 23,
  "fundamentalist-incantations": 24,
  "dragon-communion-incantations": 25,
  "frenzied-flame-incantations": 26,
  "messmer-flame-incantations": 33,
  "miquella-incantations": 34,
  "spiral-incantations": 36,
};

/** goodsType de EquipParamGoods: 5 y 17 = hechizo (de ataque y de apoyo); 16 y 18 = encantamiento. */
const SORCERY_TYPES = new Set(["5", "17"]);
const INCANTATION_TYPES = new Set(["16", "18"]);

/** Desde este id, los objetos son del DLC. */
const FIRST_DLC_ID = 2_000_000;

const REQUIREMENT_COLUMNS: [Stat, string][] = [
  ["int", "requirementIntellect"],
  ["fai", "requirementFaith"],
  ["arc", "requirementLuck"],
];

/**
 * El nombre interno de Magic.csv lleva prefijo ("[Sorcery] Comet"); solo se usa para el DLC,
 * cuyos textos no están en GoodsName.fmg del juego base.
 */
function internalName(name: string): string {
  return name.replace(/^\[[^\]]*\]\s*/, "").trim();
}

/**
 * `takenIds`: ids que ya usan otros objetos (armas y escudos). Si un hechizo se llama igual
 * (por ejemplo, el encantamiento y el arma «Beast Claw»), su id lleva detrás el tipo: beast-claw-incantation.
 */
export function convertSpells(
  magic: Record<string, string>[],
  goods: Record<string, string>[],
  en: Fmg,
  es: Fmg,
  takenIds: ReadonlySet<string> = new Set(),
): { sorceries: GeneratedItem[]; incantations: GeneratedItem[] } {
  const goodsType = new Map(goods.map((g) => [g.ID, g.goodsType ?? ""]));
  const familyBySubcategory = new Map(
    Object.entries(SUBCATEGORY_BY_FAMILY).map(([family, sub]) => [String(sub), family as BoostedSpells]),
  );

  const sorceries: GeneratedItem[] = [];
  const incantations: GeneratedItem[] = [];
  const seen = new Set<string>();

  for (const row of magic) {
    const id = row.ID ?? "";
    const type = goodsType.get(id) ?? "";
    const isSorcery = SORCERY_TYPES.has(type);
    if (!isSorcery && !INCANTATION_TYPES.has(type)) continue;
    if ((row.Name ?? "").startsWith("[NPC")) continue;

    const dlc = Number(id) >= FIRST_DLC_ID;
    const english = en[id]?.trim() || (dlc ? internalName(row.Name ?? "") : "");
    if (!english) continue;

    const category = isSorcery ? "sorcery" : "incantation";
    const baseId = toId(english);
    const itemId = takenIds.has(baseId) ? `${baseId}-${category}` : baseId;
    if (seen.has(itemId)) throw new Error(`Hechizo repetido: ${english} (${id})`);
    seen.add(itemId);

    const requirements: GeneratedItem["requirements"] = {};
    for (const [stat, column] of REQUIREMENT_COLUMNS) {
      const value = Number(row[column]);
      if (value > 0) requirements[stat] = value;
    }

    const families = [row.subCategory1, row.subCategory2]
      .map((sub) => familyBySubcategory.get(sub ?? ""))
      .filter((f): f is BoostedSpells => f !== undefined);

    const spanish = es[id]?.trim();
    const item: GeneratedItem = {
      id: itemId,
      category,
      name: spanish ? { en: english, es: spanish } : { en: english },
      dlc: dlc ? "sote" : "base",
      requirements,
      fpCost: Number(row.mp),
      slots: Number(row.slotLength),
    };
    if (families.length > 0) item.spellFamilies = [...new Set(families)];
    (isSorcery ? sorceries : incantations).push(item);
  }

  const byId = (a: GeneratedItem, b: GeneratedItem) => a.id.localeCompare(b.id);
  return { sorceries: sorceries.sort(byId), incantations: incantations.sort(byId) };
}
```

### 3. `scripts/import-catalog.ts` — sustituir el fichero entero

Cambios respecto al actual:
- la descarga de parámetros se generaliza (`paramUrl`, `paramPath` y `readParam`);
- `weaponNames` pasa a ser `fmgTable(lang, tabla)`, que sirve para `WeaponName.fmg` y `GoodsName.fmg`;
- se añaden la conversión de hechizos, su validación, la escritura de los dos ficheros y el resumen en consola.

```ts
/**
 * Importa el catálogo de armas, escudos y catalizadores desde
 * Elden Ring Weapon Calculator (https://github.com/ThomasJClark/elden-ring-weapon-calculator, MIT)
 * y lo escribe en data/generated/weapons.json y shields.json.
 * Los nombres en español salen de los textos del juego extraídos en
 * https://github.com/elden-ring-data/msg (WeaponName.fmg, juego base: el DLC queda en inglés).
 * Qué hechizos potencia cada catalizador sale de EquipParamWeapon (regulación 1.17.3), exportado
 * con Smithbox en https://github.com/pwalk0119/tarnishedbot.
 * Hechizos y encantamientos: Magic y EquipParamGoods del mismo repositorio y commit, con los nombres
 * de GoodsName.fmg (el DLC queda en inglés, con el nombre interno del parámetro).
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
import { addBoosts } from "./lib/boosts";
import { parseCsv } from "./lib/csv";
import { addSpanishNames, type Fmg } from "./lib/names";
import { convertRegulation, type RegulationJson } from "./lib/regulation";
import { convertSpells } from "./lib/spells";

const SOURCE_COMMIT = "3539d87e446f3b9d5b94157f8a2023e28ffea7d2";
const SOURCE_FILE = "regulation-vanilla-v1.17.js";
const SOURCE_URL = `https://raw.githubusercontent.com/ThomasJClark/elden-ring-weapon-calculator/${SOURCE_COMMIT}/public/${SOURCE_FILE}`;

const MSG_COMMIT = "4bbba478e478e9018d0293e0b18cd8cf706199e9";
const msgUrl = (lang: string) =>
  `https://raw.githubusercontent.com/elden-ring-data/msg/${MSG_COMMIT}/${lang}/item.msgbnd.dcx.json`;

const PARAMS_COMMIT = "14f0744d2f3a2e5ce67f50cdeada4fbf44f5073d";
const paramUrl = (param: string) =>
  `https://raw.githubusercontent.com/pwalk0119/tarnishedbot/${PARAMS_COMMIT}/data/processed/${param}.csv`;

const RAW_DIR = join(ROOT, "data", "raw");
const rawPath = join(RAW_DIR, `${SOURCE_COMMIT.slice(0, 7)}-${SOURCE_FILE.replace(/\.js$/, ".json")}`);
const msgPath = (lang: string) => join(RAW_DIR, `${MSG_COMMIT.slice(0, 7)}-msg-${lang}-item.json`);
const paramPath = (param: string) => join(RAW_DIR, `${PARAMS_COMMIT.slice(0, 7)}-${param}.csv`);

/** Un parámetro del juego exportado a CSV (descargado una vez en data/raw). */
const readParam = (param: string) => readOrDownload(paramUrl(param), paramPath(param));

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

/** Una tabla de textos (WeaponName.fmg, GoodsName.fmg…) de un idioma; el fichero agrupa varias por ruta. */
async function fmgTable(lang: string, table: string): Promise<Fmg> {
  const bundle = JSON.parse(await readOrDownload(msgUrl(lang), msgPath(lang))) as Record<string, Fmg>;
  const entry = Object.entries(bundle).find(([file]) => file.endsWith(`\\${table}`));
  if (!entry) throw new Error(`No hay ${table} en ${lang}`);
  return entry[1];
}

async function main() {
  const raw = JSON.parse(await readOrDownload(SOURCE_URL, rawPath)) as RegulationJson;
  const { weapons, shields } = convertRegulation(raw);

  const [en, es] = await Promise.all([
    fmgTable("engus", "WeaponName.fmg"),
    fmgTable("spaes", "WeaponName.fmg"),
  ]);
  const named = addSpanishNames([...weapons, ...shields], en, es);
  const boosted = addBoosts([...weapons, ...shields], await readParam("EquipParamWeapon"));

  const [goodsEn, goodsEs] = await Promise.all([
    fmgTable("engus", "GoodsName.fmg"),
    fmgTable("spaes", "GoodsName.fmg"),
  ]);
  const { sorceries, incantations } = convertSpells(
    parseCsv(await readParam("Magic")),
    parseCsv(await readParam("EquipParamGoods")),
    goodsEn,
    goodsEs,
    new Set([...weapons, ...shields].map((i) => i.id)),
  );

  // Validar antes de escribir: si algo no cumple el esquema, no se toca data/generated.
  z.array(GeneratedItemSchema).parse(weapons);
  z.array(GeneratedItemSchema).parse(shields);
  z.array(GeneratedItemSchema).parse(sorceries);
  z.array(GeneratedItemSchema).parse(incantations);

  mkdirSync(GENERATED_DIR, { recursive: true });
  writeFileSync(join(GENERATED_DIR, "weapons.json"), JSON.stringify(weapons, null, 2) + "\n");
  writeFileSync(join(GENERATED_DIR, "shields.json"), JSON.stringify(shields, null, 2) + "\n");
  writeFileSync(join(GENERATED_DIR, "sorceries.json"), JSON.stringify(sorceries, null, 2) + "\n");
  writeFileSync(join(GENERATED_DIR, "incantations.json"), JSON.stringify(incantations, null, 2) + "\n");

  const catalysts = weapons.filter((w) => w.category === "catalyst").length;
  console.log(
    `✔ ${weapons.length} armas (de ellas ${catalysts} catalizadores) y ${shields.length} escudos importados`,
  );
  console.log(`  ${named} con nombre oficial en español (el resto, en inglés)`);
  console.log(`  ${boosted} potencian algún tipo de hechizo`);
  const spells = [...sorceries, ...incantations];
  console.log(
    `✔ ${sorceries.length} hechizos y ${incantations.length} encantamientos importados ` +
      `(${spells.filter((s) => s.name.es).length} con nombre en español, ` +
      `${spells.filter((s) => s.spellFamilies).length} de alguna familia que potencian los catalizadores)`,
  );
}

main().catch((e: unknown) => {
  console.error(`✖ ${(e as Error).message}`);
  process.exit(1);
});
```

### 4. `src/model/catalog.ts` — campo `spellFamilies`

En `GeneratedItemSchema`, justo después de `slots`, añadir:

```ts
  /** Familias a las que pertenece el hechizo (las que potencian algunos catalizadores). */
  spellFamilies: z.array(BoostedSpellsSchema).min(1).optional(),
```

### 5. `src/catalog/filter.ts` — la página «Armes» solo muestra armamento

Sustituir la línea `export const CATEGORY_FILTERS = ["all", "weapon", "catalyst", "shield"] as const;` por:

```ts
/** Categorías que muestra la página «Armes» (los hechizos tienen su propia ficha). */
export const ARMAMENT_CATEGORIES = ["weapon", "catalyst", "shield"] as const;

/** true para armas, catalizadores y escudos. */
export function isArmament(item: CatalogItem): boolean {
  return (ARMAMENT_CATEGORIES as readonly string[]).includes(item.category);
}

export const CATEGORY_FILTERS = ["all", ...ARMAMENT_CATEGORIES] as const;
```

### 6. `src/pages/WeaponsPage.tsx` — filtrar los hechizos

- Añadir `isArmament,` al import de `../catalog/filter` (en orden alfabético, después de `filtersToParams`).
- Sustituir `const { items } = useGameData();` por:

```ts
  // Solo armas, catalizadores y escudos: los hechizos también están en `items`, pero no en esta página.
  const { items: allItems } = useGameData();
  const items = useMemo(() => allItems.filter(isArmament), [allItems]);
```

### 7. Generar y comprobar

1. `npm run data:import`. Las descargas nuevas (`Magic.csv`, `EquipParamGoods.csv`) van a `data/raw/`, que no se sube. Al final debe aparecer:
   ```
   ✔ 406 armas (de ellas 33 catalizadores) y 81 escudos importados
     377 con nombre oficial en español (el resto, en inglés)
     22 potencian algún tipo de hechizo
   ✔ 84 hechizos y 129 encantamientos importados (171 con nombre en español, 120 de alguna familia que potencian los catalizadores)
   ```
2. Comprobar con `git diff --stat` que `weapons.json` y `shields.json` **no cambian**.
3. Comprobar a mano en `sorceries.json` que `crystal-release` es exactamente:
   `{"id":"crystal-release","category":"sorcery","name":{"en":"Crystal Release","es":"Liberación de cristal"},"dlc":"base","requirements":{"int":41},"fpCost":34,"slots":1,"spellFamilies":["crystalian-sorcery"]}`
   y que en `incantations.json` existe `beast-claw-incantation`. Si algo no coincide, **parar y avisar**.
4. `npm run data:schemas` (cambia `data/schemas/generated-items.schema.json`).

### 8. Documentación

- `data/generated/NOTICE.md`: añadir un párrafo, después del de `boosts`, que diga que `sorceries.json` e `incantations.json` salen de `Magic.csv` y `EquipParamGoods.csv` (mismo repositorio y commit) y de `GoodsName.fmg` (mismo volcado de textos), que el DLC queda en inglés con el nombre interno, y que la familia se obtiene de `subCategory1/2` según `SUBCATEGORY_BY_FAMILY`.
- `DOCUMENTATION.md`, apartado del flujo de datos generados (§7): sustituir «Hechizos y cenizas de guerra: fuente pendiente» (o la frase equivalente) por «Hechizos y encantamientos: `scripts/lib/spells.ts` (Magic + EquipParamGoods + GoodsName). Cenizas de guerra: fuente pendiente». En el árbol de `scripts/lib/`, añadir `csv.ts` y `spells.ts`.

## Tests

- `tests/csv.test.ts` (nuevo):

```ts
import { describe, expect, it } from "vitest";
import { parseCsv } from "../scripts/lib/csv";

describe("parseCsv", () => {
  it("lee la cabecera como claves y respeta comas y comillas dentro de comillas", () => {
    const csv = 'ID,Name,mp\r\n6001,"[Incantation] O, Flame!",16\n6002,"Say ""hi""",0\n\n';
    expect(parseCsv(csv)).toEqual([
      { ID: "6001", Name: "[Incantation] O, Flame!", mp: "16" },
      { ID: "6002", Name: 'Say "hi"', mp: "0" },
    ]);
  });

  it("rellena con vacío las columnas que faltan al final de una fila", () => {
    expect(parseCsv("a,b,c\n1,2")).toEqual([{ a: "1", b: "2", c: "" }]);
  });
});
```

- `tests/spells.test.ts` (nuevo):

```ts
import { describe, expect, it } from "vitest";
import { convertSpells, SUBCATEGORY_BY_FAMILY } from "../scripts/lib/spells";
import { BOOSTED_SPELLS } from "../src/model";

/** Fila de Magic.csv con lo que usa la conversión. */
const magic = (id: string, name: string, extra: Record<string, string> = {}) => ({
  ID: id,
  Name: name,
  mp: "10",
  slotLength: "1",
  requirementIntellect: "0",
  requirementFaith: "0",
  requirementLuck: "0",
  subCategory1: "0",
  subCategory2: "0",
  ...extra,
});

const magicRows = [
  magic("4000", "[Sorcery] Glintstone Pebble", { requirementIntellect: "10", mp: "7" }),
  magic("4310", "[Sorcery] Crystal Release", { requirementIntellect: "41", mp: "34", subCategory1: "5" }),
  magic("6400", "[Incantation] Discus of Light", {
    requirementFaith: "21",
    subCategory1: "24",
    subCategory2: "34",
  }),
  magic("6500", "[Incantation] Beast Claw", {
    requirementFaith: "23",
    requirementLuck: "0",
    subCategory1: "23",
  }),
  magic("2007700", "[Sorcery] Golden Arcs", { requirementFaith: "20", slotLength: "2", subCategory1: "36" }),
  magic("4001", "[NPC: Sorcery] Glintstone Pebble"),
  magic("9999", "[Sorcery] Unused"),
];

const goods = [
  { ID: "4000", goodsType: "5" },
  { ID: "4310", goodsType: "5" },
  { ID: "6400", goodsType: "16" },
  { ID: "6500", goodsType: "16" },
  { ID: "2007700", goodsType: "16" },
  { ID: "4001", goodsType: "5" },
  { ID: "9999", goodsType: "0" },
];

const en = {
  "4000": "Glintstone Pebble",
  "4310": "Crystal Release",
  "6400": "Discus of Light",
  "6500": "Beast Claw",
  "4001": "Glintstone Pebble",
};
const es = {
  "4000": "Guijarro de piedras refulgentes",
  "4310": "Liberación de cristal",
  "6400": "Disco de luz",
};

describe("convertSpells", () => {
  const { sorceries, incantations } = convertSpells(magicRows, goods, en, es, new Set(["beast-claw"]));

  it("separa hechizos y encantamientos por goodsType, sin los de NPC ni los que no son del jugador", () => {
    expect(sorceries.map((s) => s.id)).toEqual(["crystal-release", "glintstone-pebble"]);
    expect(incantations.map((s) => s.id)).toEqual([
      "beast-claw-incantation",
      "discus-of-light",
      "golden-arcs",
    ]);
  });

  it("toma requisitos, PF, huecos y familias de Magic, y el nombre de GoodsName", () => {
    expect(sorceries.find((s) => s.id === "crystal-release")).toEqual({
      id: "crystal-release",
      category: "sorcery",
      name: { en: "Crystal Release", es: "Liberación de cristal" },
      dlc: "base",
      requirements: { int: 41 },
      fpCost: 34,
      slots: 1,
      spellFamilies: ["crystalian-sorcery"],
    });
    expect(incantations.find((s) => s.id === "discus-of-light")?.spellFamilies).toEqual([
      "fundamentalist-incantations",
      "miquella-incantations",
    ]);
  });

  it("el DLC usa el nombre interno sin prefijo; un id ocupado lleva el tipo detrás", () => {
    expect(incantations.find((s) => s.id === "golden-arcs")).toMatchObject({
      name: { en: "Golden Arcs" },
      dlc: "sote",
      slots: 2,
      spellFamilies: ["spiral-incantations"],
    });
    expect(incantations.find((s) => s.id === "beast-claw-incantation")?.name).toEqual({ en: "Beast Claw" });
  });

  it("hay subcategoría para cada familia que potencian los catalizadores", () => {
    expect(Object.keys(SUBCATEGORY_BY_FAMILY).sort()).toEqual([...BOOSTED_SPELLS].sort());
  });
});
```

- `tests/catalog-filter.test.ts`: añadir `isArmament,` al import de `../src/catalog/filter` (después de `gradeBetween`) y este bloque al final:

```ts
describe("isArmament", () => {
  it("acepta armas, catalizadores y escudos, no hechizos", () => {
    expect([longsword, staff].every(isArmament)).toBe(true);
    expect(isArmament({ ...staff, id: "comet", category: "sorcery" })).toBe(false);
  });
});
```

- `tests/data.test.ts` no cambia: ahora valida también los 213 hechizos.

## Criterios de aceptación

- [ ] `npm run data:import` imprime las cuatro líneas del paso 7.
- [ ] `weapons.json` y `shields.json` sin cambios; `sorceries.json` e `incantations.json` nuevos.
- [ ] `npm run data:validate` muestra `sorceries: 84, incantations: 129` y ningún problema de integridad.
- [ ] La página «Armes» sigue diciendo «… de 487 objectes» con todos los filtros quitados.
- [ ] La portada cuenta ahora 700 objetos (487 + 213).
- [ ] `npm run check` (88 tests) y `npm run build` en verde.

## Explicación esperada

- Qué es un parámetro del juego exportado a CSV, y por qué el tipo sale de `EquipParamGoods` y no del nombre.
- Cómo se descubrió `SUBCATEGORY_BY_FAMILY` (catalizador → `residentSpEffectId` → `SpEffectParam.magicSubCategoryChange1`) y por qué un hechizo puede tener dos familias (Disco de luz: fundamentalista y Miquella).
- Por qué hace falta un lector de CSV que entienda comillas.
- Traza con `fichero:línea`: `npm run data:import` → `readParam("Magic")` → `parseCsv` → `convertSpells` (filtra por `goodsType`, nombre de `GoodsName`, requisitos, familias, id único) → validación con `GeneratedItemSchema` → `sorceries.json`/`incantations.json` → `build-data.ts` los une en `items` → la web los recibe en `useGameData().items` → `WeaponsPage` los descarta con `isArmament`.
