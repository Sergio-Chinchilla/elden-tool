# TAREA-002 · Catálogo de armas, escudos y catalizadores

Estado: hecha (2026-12-05)
Depende de: ninguna (se puede hacer antes o después de TAREA-001)

## Objetivo

`data/generated/` deja de estar vacío: contiene **406 armas (33 de ellas catalizadores) y 81 escudos** del juego actual (versión 1.17, incluido el DLC marcado como `dlc: sote`), con requisitos, escalado por afinidad, tipo de mejora, daño base y acumulación de estados. Se generan con un comando (`npm run data:import`) a partir de una fuente abierta y fijada a una versión concreta. La portada de la web pasa a decir «487 objectes».

Es la base para que el editor etiquete armas para las builds (tarea posterior: editor de etiquetas del catálogo).

## Contexto

- **Cambio de fuente: erdb → Elden Ring Weapon Calculator.** El plan original usaba [erdb](https://github.com/EldenRingDatabase/erdb), pero su último commit es de julio de 2023 y sus datos llegan solo a la versión 1.10 del juego (sin DLC ni los cambios de equilibrio posteriores). [Elden Ring Weapon Calculator](https://github.com/ThomasJClark/elden-ring-weapon-calculator) (Tom Clark, **licencia MIT**, fichero `COPYING`) se mantiene al día (commit `3539d87`, 29-10-2026) y publica en `public/regulation-vanilla-v1.17.js` todos los parámetros de armas extraídos del juego. Pese a la extensión `.js`, el fichero es **JSON puro** (unos 1,1 MB).
- Formato de la fuente: `weapons` tiene **una fila por arma y afinidad** (3 296 filas, 488 armas). `affinityId`: `-1` = arma única (no admite cenizas), `0` = estándar, `1…12` = pesada, afilada, de calidad, de fuego, de llama sagrada, de rayo, sagrada, mágica, gélida, venenosa, sangrienta, oculta. `reinforceTypes[id]` tiene una entrada por nivel de mejora (26 = +0…+25, piedras normales; 11 = +0…+10, piedras sombrías). `scalingTiers` da los umbrales de las letras de escalado.
- El modelo ya existe: `GeneratedItemSchema` en `src/model/catalog.ts`; colecciones `weapons` y `shields` en `src/model/collections.ts` (los catalizadores van en `weapons` con `category: "catalyst"`). `scripts/lib/data.ts` → `loadGenerated()` ya lee `data/generated/*.json`, y `scripts/build-data.ts` ya los une con `item-extras` en `public/data/items.*.json`.
- **Nombres:** la fuente solo trae el nombre en inglés. Hoy `GeneratedItemSchema.name` exige español (`LocalizedSchema`). Esta tarea crea un esquema de nombre propio para objetos, con el inglés obligatorio y el español/catalán opcionales, y una función que muestra el inglés si falta la traducción. Los nombres en español se añadirán en una tarea posterior.
- `data/raw/` ya está en `.gitignore`: ahí se guarda la descarga para no repetirla.
- `data/generated/` está en `.prettierignore` (Prettier no lo formatea).

## Fuera de alcance

- Hechizos, encantamientos y cenizas de guerra (la fuente no los tiene; tarea posterior).
- Curvas de cálculo de daño (CalcCorrectGraph, AttackElementCorrect): se necesitarán para la calculadora de AR (v1.x) y saldrán de la misma fuente, pero no ahora.
- Nombres en español, etiquetas, editor visual del catálogo.
- No tocar `data/curated/`.

## Pasos

### 1. `src/model/catalog.ts` — nombre de objeto con el inglés obligatorio

Justo **antes** de `export const GeneratedItemSchema`, añadir:

```ts
/**
 * Nombre de un objeto generado. La fuente solo trae el inglés: el español y el catalán
 * son opcionales y, si faltan, la web muestra el inglés (localizeName en src/i18n/translate.ts).
 */
export const ItemNameSchema = z.object({
  en: z.string().trim().min(1, "Falta el nombre en inglés"),
  es: z.string().trim().min(1, "El nombre en español no puede estar vacío").optional(),
  ca: z.string().trim().min(1, "El nombre en catalán no puede estar vacío").optional(),
});
export type ItemName = z.infer<typeof ItemNameSchema>;
```

Y dentro de `GeneratedItemSchema`, cambiar `name: LocalizedSchema,` por `name: ItemNameSchema,`. (`CatalogItemSchema` copia los campos de `GeneratedItemSchema`, así que hereda el cambio solo.) No quitar `LocalizedSchema` del import: lo siguen usando otros esquemas del fichero.

En el comentario de `GeneratedItemSchema`, cambiar «sale de erdb» por «sale de Elden Ring Weapon Calculator (scripts/import-catalog.ts)».

### 2. `src/i18n/translate.ts` — mostrar el nombre de un objeto

Cambiar el import de la línea 4 por:

```ts
import { DEFAULT_LANGUAGE, type ItemName, type Language, type Localized } from "../model";
```

Y añadir al final del fichero:

```ts
/** Nombre de un objeto del catálogo: idioma pedido → español → inglés. */
export function localizeName(name: ItemName, language: Language): string {
  if (language === "en") return name.en;
  if (language === "ca") return name.ca ?? name.es ?? name.en;
  return name.es ?? name.en;
}
```

### 3. `scripts/lib/regulation.ts` (nuevo) — conversión

Contenido completo (ya probado; pasa ESLint y Prettier):

```ts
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
```

### 4. `scripts/import-catalog.ts` (nuevo) — descargar, convertir, validar y escribir

```ts
/**
 * Importa el catálogo de armas, escudos y catalizadores desde
 * Elden Ring Weapon Calculator (https://github.com/ThomasJClark/elden-ring-weapon-calculator, MIT)
 * y lo escribe en data/generated/weapons.json y shields.json.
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
import { convertRegulation, type RegulationJson } from "./lib/regulation";

const SOURCE_COMMIT = "3539d87e446f3b9d5b94157f8a2023e28ffea7d2";
const SOURCE_FILE = "regulation-vanilla-v1.17.js";
const SOURCE_URL = `https://raw.githubusercontent.com/ThomasJClark/elden-ring-weapon-calculator/${SOURCE_COMMIT}/public/${SOURCE_FILE}`;

const RAW_DIR = join(ROOT, "data", "raw");
const rawPath = join(RAW_DIR, `${SOURCE_COMMIT.slice(0, 7)}-${SOURCE_FILE.replace(/\.js$/, ".json")}`);

async function main() {
  if (!existsSync(rawPath)) {
    console.log(`Descargando ${SOURCE_URL}…`);
    const response = await fetch(SOURCE_URL);
    if (!response.ok) throw new Error(`Descarga fallida: HTTP ${response.status}`);
    mkdirSync(RAW_DIR, { recursive: true });
    writeFileSync(rawPath, await response.text());
  }

  const raw = JSON.parse(readFileSync(rawPath, "utf8")) as RegulationJson;
  const { weapons, shields } = convertRegulation(raw);

  // Validar antes de escribir: si algo no cumple el esquema, no se toca data/generated.
  z.array(GeneratedItemSchema).parse(weapons);
  z.array(GeneratedItemSchema).parse(shields);

  mkdirSync(GENERATED_DIR, { recursive: true });
  writeFileSync(join(GENERATED_DIR, "weapons.json"), JSON.stringify(weapons, null, 2) + "\n");
  writeFileSync(join(GENERATED_DIR, "shields.json"), JSON.stringify(shields, null, 2) + "\n");

  const catalysts = weapons.filter((w) => w.category === "catalyst").length;
  console.log(
    `✔ ${weapons.length} armas (de ellas ${catalysts} catalizadores) y ${shields.length} escudos importados`,
  );
}

main().catch((e: unknown) => {
  console.error(`✖ ${(e as Error).message}`);
  process.exit(1);
});
```

### 5. Quitar el importador antiguo

- Borrar `scripts/import-erdb.ts`.
- `package.json`: cambiar `"data:import": "tsx scripts/import-erdb.ts"` por `"data:import": "tsx scripts/import-catalog.ts"`.

### 6. Generar los datos

Ejecutar `npm run data:import`. Debe terminar con:

```
✔ 406 armas (de ellas 33 catalizadores) y 81 escudos importados
```

y crear `data/generated/weapons.json` y `data/generated/shields.json` (unos 340 KB y 60 KB). Estos dos ficheros **se suben al repositorio** (la CI y el despliegue no descargan nada). La copia de `data/raw/` no se sube (ya está ignorada).

Comprobar a mano tres registros de `weapons.json`:
- `longsword`: `requirements` `{ "str": 10, "dex": 10 }`, `upgrade` `"smithing"`, `baseDamage` `{ "physical": 110 }`, `scalingByAffinity` con 13 afinidades.
- `moonveil`: `canInfuse` `false`, `upgrade` `"somber"`, `statusBuildup` `{ "bleed": 50 }`.
- `meteorite-staff`: `category` `"catalyst"`, sin `upgrade`.

Si algún número no coincide, **parar y avisar**: no corregir los datos a mano.

### 7. Esquemas JSON

Ejecutar `npm run data:schemas`. Solo debe cambiar `data/schemas/generated-items.schema.json` (el nombre deja de exigir `es`).

### 8. Créditos y licencia de la fuente

- `data/generated/NOTICE.md` (nuevo). La licencia MIT pide conservar el aviso de copyright junto a las partes copiadas:

  ```markdown
  # Procedencia de los datos generados

  `weapons.json` y `shields.json` se generan con `npm run data:import` a partir de
  `public/regulation-vanilla-v1.17.js` de Elden Ring Weapon Calculator
  (https://github.com/ThomasJClark/elden-ring-weapon-calculator, commit 3539d87).
  No se editan a mano.

  Licencia de la fuente:

  (pegar aquí, tal cual, el texto completo del fichero COPYING de ese repositorio:
  empieza por «Copyright (c) 2022 Tom Clark <tom@tclark.io>» y es la licencia MIT)
  ```

  Texto de `COPYING` a pegar:

  ```
  Copyright (c) 2022 Tom Clark <tom@tclark.io>

  Permission is hereby granted, free of charge, to any person obtaining a copy
  of this software and associated documentation files (the "Software"), to deal
  in the Software without restriction, including without limitation the rights
  to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
  copies of the Software, and to permit persons to whom the Software is
  furnished to do so, subject to the following conditions:

  The above copyright notice and this permission notice shall be included in all
  copies or substantial portions of the Software.

  THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
  IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
  FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
  AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
  LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
  OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
  SOFTWARE.
  ```

- `data/i18n/*.json`, clave `footer.credits` (sustituir el valor entero):

  | Idioma | Valor nuevo |
  | --- | --- |
  | ca | `Dades d'armes: Elden Ring Weapon Calculator de Tom Clark (MIT). Referència: Elden Ring Wiki a wiki.gg (CC BY-SA 4.0).` |
  | es | `Datos de armas: Elden Ring Weapon Calculator de Tom Clark (MIT). Referencia: Elden Ring Wiki en wiki.gg (CC BY-SA 4.0).` |
  | en | `Weapon data: Elden Ring Weapon Calculator by Tom Clark (MIT). Reference: Elden Ring Wiki on wiki.gg (CC BY-SA 4.0).` |

### 9. Sustituir las menciones a erdb

Cambiar cada mención para que diga Elden Ring Weapon Calculator (o «la fuente de datos generados») e `import-catalog.ts`:

| Fichero | Línea aprox. | Qué poner |
| --- | --- | --- |
| `DOCUMENTATION.md` | 19 (tabla de decisiones) | `Datos numéricos` → `[Elden Ring Weapon Calculator](https://github.com/ThomasJClark/elden-ring-weapon-calculator) (MIT)` · motivo: `Extraídos de los ficheros del juego y al día (v1.17). erdb se descartó: sin cambios desde 2023 (v1.10)` |
| `DOCUMENTATION.md` | 44 y 71 (árbol) | `generated/  # Armas y escudos importados (no se edita a mano)` y `import-catalog.ts  # Importa armas y escudos → data/generated` |
| `DOCUMENTATION.md` | §3.6 | Bajo el bloque de código, una nota: el nombre de los objetos usa `ItemName` (inglés obligatorio; `es`/`ca` opcionales, con `localizeName` como respaldo) |
| `DOCUMENTATION.md` | 417 | «con los parámetros de la fuente de datos generados» |
| `DOCUMENTATION.md` | 471–472 (§7, pasos 1 y 2) | 1: `npm run data:import` descarga el fichero de Elden Ring Weapon Calculator fijado a un commit (copia en `data/raw/`). 2: `scripts/import-catalog.ts` lo convierte con `scripts/lib/regulation.ts`, lo valida y escribe `data/generated/weapons.json` y `shields.json`. Hechizos y cenizas de guerra: fuente pendiente. |
| `DOCUMENTATION.md` | 526–527 (§10) | Datos generados: derivados del juego mediante Elden Ring Weapon Calculator (MIT, aviso en `data/generated/NOTICE.md`) · créditos a Elden Ring Weapon Calculator y wiki.gg |
| `DOCUMENTATION.md` | 540 (plan) | `Catálogo importado (armas y escudos hechos en TAREA-002), …` |
| `README.md` | 115 | `Datos numéricos de armas y escudos de [Elden Ring Weapon Calculator](https://github.com/ThomasJClark/elden-ring-weapon-calculator) (MIT).` |
| `CLAUDE.md` | 26, 32, 44 | `salida de scripts/import-catalog.ts`; en la lista de scripts `import-catalog`; fuentes: `Elden Ring Weapon Calculator (datos generados) y eldenring.wiki.gg` (mantener el resto de la frase) |
| `src/model/collections.ts` | 40 | `/** Ficheros de data/generated (salida de scripts/import-catalog.ts). */` |
| `scripts/lib/data.ts` | 79 | `/** Lee data/generated/*.json (salida de scripts/import-catalog.ts). */` |
| `docs/como-funciona.md` | 54 | `data/generated/*.json   Armas y escudos (npm run data:import)` |

Al terminar, `grep -rn erdb --exclude-dir=node_modules --exclude-dir=tareas .` solo debe encontrar la frase de la tabla de decisiones que explica por qué se descartó.

## Tests

- `tests/regulation.test.ts` (nuevo). Contenido completo:

```ts
import { describe, expect, it } from "vitest";
import { convertRegulation, toGrade, toId, type RegulationJson } from "../scripts/lib/regulation";

const TIERS: [number, string][] = [
  [1.75, "S"],
  [1.4, "A"],
  [0.9, "B"],
  [0.6, "C"],
  [0.25, "D"],
  [0.01, "E"],
];

const level = { attack: { "0": 1, "1": 1, "2": 1, "3": 1, "4": 1 } };

/** Datos mínimos con la misma forma que regulation-vanilla-v1.17.js. */
const sample: RegulationJson = {
  scalingTiers: TIERS,
  reinforceTypes: {
    "0": Array.from({ length: 26 }, () => level),
    "100": Array.from({ length: 26 }, () => level),
    "2200": Array.from({ length: 11 }, () => level),
    "3000": [level],
  },
  statusSpEffectParams: { "6401": { "7": 50 } },
  weapons: [
    {
      weaponName: "Longsword",
      affinityId: 0,
      weaponType: 3,
      requirements: { str: 10, dex: 10 },
      attack: [[0, 110]],
      attributeScaling: [
        ["str", 0.5],
        ["dex", 0.33],
      ],
      reinforceTypeId: 0,
    },
    {
      weaponName: "Longsword",
      affinityId: 1,
      weaponType: 3,
      requirements: { str: 10, dex: 10 },
      attack: [[0, 105]],
      attributeScaling: [["str", 0.48]],
      reinforceTypeId: 100,
    },
    {
      weaponName: "Moonveil",
      affinityId: -1,
      weaponType: 13,
      requirements: { str: 12, dex: 18, int: 23 },
      attack: [
        [0, 73],
        [1, 87],
      ],
      attributeScaling: [
        ["str", 0.12],
        ["dex", 0.5],
        ["int", 0.6],
      ],
      statusSpEffectParamIds: [6401, 0, 0],
      reinforceTypeId: 2200,
    },
    {
      weaponName: "Meteorite Staff",
      affinityId: -1,
      weaponType: 57,
      requirements: { str: 6, int: 18 },
      attack: [[0, 39]],
      attributeScaling: [
        ["str", 0.25],
        ["int", 1.92],
      ],
      reinforceTypeId: 3000,
      sorceryTool: true,
    },
    {
      weaponName: "Brass Shield",
      affinityId: -1,
      weaponType: 67,
      requirements: { str: 16 },
      attack: [[0, 84]],
      attributeScaling: [["str", 0.4]],
      reinforceTypeId: 0,
      dlc: true,
    },
    {
      weaponName: "Unarmed",
      affinityId: -1,
      weaponType: 35,
      requirements: {},
      attack: [[0, 20]],
      attributeScaling: [],
      reinforceTypeId: 0,
    },
  ],
};

describe("toId", () => {
  it("pasa a kebab-case sin acentos ni apóstrofos", () => {
    expect(toId("Varré's Bouquet")).toBe("varres-bouquet");
    expect(toId("Great Épée")).toBe("great-epee");
    expect(toId("Greatsword of Radahn (Lord)")).toBe("greatsword-of-radahn-lord");
  });
});

describe("toGrade", () => {
  it("usa la primera franja alcanzada", () => {
    expect(toGrade(1.92, TIERS)).toBe("S");
    expect(toGrade(0.6, TIERS)).toBe("C");
    expect(toGrade(0.33, TIERS)).toBe("D");
    expect(toGrade(0.12, TIERS)).toBe("E");
    expect(toGrade(0, TIERS)).toBeUndefined();
  });
});

describe("convertRegulation", () => {
  const { weapons, shields } = convertRegulation(sample);
  const byId = (id: string) => [...weapons, ...shields].find((i) => i.id === id);

  it("separa armas y escudos, ordena por id y descarta Unarmed", () => {
    expect(weapons.map((w) => w.id)).toEqual(["longsword", "meteorite-staff", "moonveil"]);
    expect(shields.map((s) => s.id)).toEqual(["brass-shield"]);
  });

  it("un arma infusionable tiene escalado por afinidad", () => {
    expect(byId("longsword")).toEqual({
      id: "longsword",
      category: "weapon",
      name: { en: "Longsword" },
      dlc: "base",
      subtype: "straight-sword",
      requirements: { str: 10, dex: 10 },
      scaling: { str: "D", dex: "D" },
      canInfuse: true,
      scalingByAffinity: { standard: { str: "D", dex: "D" }, heavy: { str: "D" } },
      upgrade: "smithing",
      baseDamage: { physical: 110 },
    });
  });

  it("un arma única: piedras sombrías, daño mixto y sangrado", () => {
    expect(byId("moonveil")).toMatchObject({
      canInfuse: false,
      upgrade: "somber",
      scaling: { str: "E", dex: "D", int: "C" },
      baseDamage: { physical: 73, magic: 87 },
      statusBuildup: { bleed: 50 },
    });
    expect(byId("moonveil")).not.toHaveProperty("scalingByAffinity");
  });

  it("catalizador sin mejora y escudo del DLC", () => {
    expect(byId("meteorite-staff")).toMatchObject({ category: "catalyst", scaling: { int: "S" } });
    expect(byId("meteorite-staff")).not.toHaveProperty("upgrade");
    expect(byId("brass-shield")).toMatchObject({ category: "shield", dlc: "sote" });
  });
});
```

- `tests/i18n.test.ts`: añadir `localizeName` al import de `../src/i18n/translate` y este bloque al final:

```ts
describe("localizeName", () => {
  it("cae al español y luego al inglés", () => {
    expect(localizeName({ en: "Longsword" }, "ca")).toBe("Longsword");
    expect(localizeName({ en: "Longsword", es: "Espada larga" }, "ca")).toBe("Espada larga");
    expect(localizeName({ en: "Longsword", es: "Espada larga", ca: "Espasa llarga" }, "ca")).toBe("Espasa llarga");
    expect(localizeName({ en: "Longsword", es: "Espada larga" }, "en")).toBe("Longsword");
    expect(localizeName({ en: "Longsword" }, "es")).toBe("Longsword");
  });
});
```

- `tests/data.test.ts` no cambia: ya valida los ficheros reales, así que ahora también comprueba los 487 objetos.

Ensayo previo en una copia del proyecto: con estos pasos pasan 48 tests, `npm run data:validate` da `weapons: 406, shields: 81` y `npm run build` funciona.

## Criterios de aceptación

- [ ] `npm run data:import` imprime 406 armas (33 catalizadores) y 81 escudos.
- [ ] `data/generated/weapons.json`, `shields.json` y `NOTICE.md` existen; `scripts/import-erdb.ts` ya no.
- [ ] `npm run data:validate` muestra `weapons: 406, shields: 81`.
- [ ] `npm run check` (48 tests) y `npm run build` en verde.
- [ ] En `npm run dev`, la portada dice «487 objectes».
- [ ] El pie muestra los créditos nuevos en los tres idiomas.
- [ ] Ningún fichero de `data/curated/` modificado.

## Explicación esperada

- Por qué se cambia erdb por Elden Ring Weapon Calculator (versión del juego, mantenimiento, misma licencia MIT) y qué obliga la licencia MIT (`NOTICE.md`).
- Qué es una «fila por afinidad» y cómo se agrupan en un solo objeto (`groups` en `regulation.ts`).
- Cómo se calcula la letra de escalado con `scalingTiers` (ejemplo: 0,6 de INT en Moonveil → C).
- Por qué la conversión es una función pura separada del script (para testearla sin red ni disco).
- Traza con `fichero:línea`: `npm run data:import` → `import-catalog.ts` descarga o lee `data/raw/` → `convertRegulation` → validación con `GeneratedItemSchema` → `data/generated/*.json` → `npm run data:build` (`build-data.ts`, unión con `item-extras`) → `public/data/items.*.json` → `src/data/load.ts` lo descarga y valida con `CatalogItemSchema` → la portada cuenta los objetos.
