# TAREA-009 · Editor visual: etiquetar armas y objetos para las builds

Estado: hecha (2026-12-17)
Depende de: ninguna. Es independiente de la TAREA-010 y se pueden lanzar en paralelo.

## Objetivo

En el editor visual (Sveltia CMS) aparece un apartado nuevo, **«Armas y objetos: etiquetas para builds»**, que edita `data/curated/item-extras.yaml`. Por cada objeto, el editor:

1. **Elige el objeto** en un desplegable **con buscador** entre los 700 del catálogo (armas, escudos, catalizadores, hechizos y encantamientos), escribiendo parte del nombre en español o en inglés. Cada opción se ve así: «Bastón de cristal · Crystal Staff (catalizador)».
2. **Le pone etiquetas** de la lista de `tags.yaml`, como mínimo una: magia, sangrado, INT…
3. **Opcionalmente, explica cómo se consigue**: descripción, zona, requisitos, cuándo se pierde y enlaces.

Ese tercer bloque pasa a ser **opcional** en el modelo, para que se pueda etiquetar sin escribir todavía cómo se consigue el objeto.

Ya está probada en una copia exacta del repositorio actual (`main`, commit `df32cd4`):
- pasan los 95 tests y el build;
- la configuración generada es **válida contra el JSON Schema oficial de Sveltia CMS 5.5.0**;
- con un registro de prueba (`moonveil` con `[magic, stat-int, stat-dex]` y sin «cómo conseguirlo»), `npm run data:validate` lo acepta y la web lo carga.

## Contexto

- Un desplegable de Sveltia (widget `relation`) solo puede leer **un fichero**, y el catálogo está repartido en cuatro (`data/generated/weapons|shields|sorceries|incantations.json`). Por eso `npm run cms:config` genera además un **índice** con un id y un nombre legible por objeto, `public/admin/catalog-index.json`.
  - El índice se declara en el editor como una colección **oculta** (`hide: true`), así tu amigo no lo ve ni puede tocarlo.
  - El desplegable «Objeto» apunta a esa colección.
- El índice sale de `data/generated`. Por eso:
  - `npm run data:import` pasa a ejecutar también `npm run cms:config` al terminar;
  - la CI comprueba que el índice esté al día, igual que ya hace con `config.yml`.
- El editor publicado lee los ficheros directamente del repositorio en GitHub, así que **`catalog-index.json` se sube** como `config.yml`.
- La integridad ya comprueba que un `item-extras` apunte a un objeto que existe y que sus etiquetas sean de tipo mecánica, temática, tipo o atributo (`src/model/integrity.ts`, ~línea 160). Solo hay que adaptarla a que `acquisition` sea opcional.
- Recordatorio: la web (`WeaponPage.tsx`) ya solo muestra «Com aconseguir-lo» si existe `acquisition`, así que no hay que tocarla.

## Fuera de alcance

- Etiquetas automáticas (por ejemplo, «sangrado» a todas las armas con acumulación de hemorragia): sería una tarea aparte.
- Filtrar las armas por etiqueta en la web.
- Editar presets de builds (`builds.yaml`) en el editor.

## Pasos

### 1. `src/model/catalog.ts` — `acquisition` opcional en `ItemExtraSchema`

```ts
export const ItemExtraSchema = z.strictObject({
  id: IdSchema,
  tags: z.array(IdSchema).min(1),
  /** Opcional: se puede etiquetar un arma sin explicar todavía cómo se consigue. */
  acquisition: AcquisitionSchema.optional(),
});
```

### 2. `src/model/integrity.ts` — adaptar a `acquisition` opcional

En el bucle de `curated["item-extras"]` (~líneas 167–170), usar `extra.acquisition?.` en las tres comprobaciones:

```ts
    if (extra.acquisition?.zone && !zoneIds.has(extra.acquisition.zone))
      issue("item-extras", extra.id, `acquisition.zone: la zona "${extra.acquisition.zone}" no existe`);
    checkCondition("item-extras", extra.id, "acquisition.requires", extra.acquisition?.requires);
    checkCondition("item-extras", extra.id, "acquisition.lostIf", extra.acquisition?.lostIf);
```

### 3. `scripts/lib/cms-index.ts` (nuevo)

```ts
/**
 * Índice del catálogo para el editor visual: un id y una etiqueta legible por objeto.
 * El editor lo usa para el desplegable «Objeto» de las etiquetas de builds (item-extras),
 * porque un desplegable de Sveltia solo puede leer un fichero y el catálogo está en cuatro.
 */
import type { GeneratedItem, ItemCategory } from "../../src/model";

export interface CatalogIndexEntry {
  id: string;
  /** "Bastón de cristal · Crystal Staff (catalizador)". */
  label: string;
}

const CATEGORY_LABELS: Partial<Record<ItemCategory, string>> = {
  weapon: "arma",
  catalyst: "catalizador",
  shield: "escudo",
  sorcery: "hechizo",
  incantation: "encantamiento",
};

export function buildCatalogIndex(items: GeneratedItem[]): CatalogIndexEntry[] {
  return items
    .map((item) => {
      const names =
        item.name.es && item.name.es !== item.name.en ? `${item.name.es} · ${item.name.en}` : item.name.en;
      const category = CATEGORY_LABELS[item.category] ?? item.category;
      const dlc = item.dlc === "sote" ? ", DLC" : "";
      return { id: item.id, label: `${names} (${category}${dlc})` };
    })
    .sort((a, b) => a.label.localeCompare(b.label, "es"));
}
```

### 4. `scripts/build-cms-config.ts`

Aplicar exactamente estos cambios (formato `diff`: las líneas con `+` se añaden y las de `-` se quitan):

```diff
--- /home/claude/sergio-chinchilla/elden-tool/scripts/build-cms-config.ts	2026-12-17 16:28:29.342423917 +0100
+++ /tmp/u2_009x/scripts/build-cms-config.ts	2026-12-17 16:40:01.000000000 +0100
@@ -26,7 +26,8 @@
   type NpcState,
   type TagKind,
 } from "../src/model";
-import { ROOT } from "./lib/data";
+import { buildCatalogIndex } from "./lib/cms-index";
+import { ROOT, loadGenerated } from "./lib/data";
 
 // ---------------------------------------------------------------------------
 // Ajustes del repositorio y del inicio de sesión
@@ -293,6 +294,44 @@
   "Puntos de no retorno: lo que hace que ya no se pueda conseguir o hacer.",
 );
 
+// --- Etiquetas de builds (item-extras) ---------------------------------------
+
+/** Desplegable de un objeto del catálogo (armas, escudos, catalizadores y hechizos), con buscador. */
+const catalogItemField: Field = {
+  name: "id",
+  label: "Objeto",
+  hint: "Escribe parte del nombre (en español o en inglés) para buscarlo.",
+  widget: "relation",
+  collection: "catalogo",
+  file: "indice",
+  value_field: "items.*.id",
+  display_fields: ["{{items.*.label}}"],
+  search_fields: ["items.*.label", "items.*.id"],
+};
+
+const itemExtraFields: Field[] = [
+  catalogItemField,
+  relation("tags", "Etiquetas para builds", "tags", {
+    multiple: true,
+    min: 1,
+    hint: "Solo etiquetas de mecánica, temática, tipo o atributo (las de progresión no valen aquí).",
+  }),
+  {
+    name: "acquisition",
+    label: "Cómo conseguirlo (opcional)",
+    widget: "object",
+    required: false,
+    collapsed: true,
+    fields: [
+      localized("description", "Descripción"),
+      relation("zone", "Zona donde se consigue", "zones", { required: false }),
+      condition("requires", "Requisitos", "Lo que hay que haber hecho antes de poder conseguirlo."),
+      condition("lostIf", "Se pierde si…", "Lo que hace que ya no se pueda conseguir."),
+      ...urlFields,
+    ],
+  },
+];
+
 // --- Campos comunes de los nodos de progresión -----------------------------
 
 function nodeFields(kind: string, extra: Field[], zoneRequired = false): Field[] {
@@ -438,6 +477,13 @@
           spoilerField,
           urlFields[0]!,
         ]),
+        dataFile(
+          "item-extras",
+          "Armas y objetos: etiquetas para builds",
+          "objeto",
+          itemExtraFields,
+          "{{fields.id}}",
+        ),
         dataFile("endings", "Finales", "final", [
           idField,
           localized("name", "Nombre"),
@@ -483,9 +529,43 @@
         ),
       ],
     },
+    {
+      // Solo para el desplegable «Objeto» de item-extras: oculta y sin poder editarla.
+      name: "catalogo",
+      label: "Índice del catálogo (generado)",
+      hide: true,
+      files: [
+        {
+          name: "indice",
+          label: "Índice del catálogo",
+          file: "public/admin/catalog-index.json",
+          format: "json",
+          fields: [
+            {
+              name: "items",
+              label: "Objetos",
+              widget: "list",
+              root: true,
+              fields: [
+                { name: "id", label: "Id", widget: "string" },
+                { name: "label", label: "Nombre", widget: "string" },
+              ],
+            },
+          ],
+        },
+      ],
+    },
   ],
 };
 
+// Índice del catálogo (lo lee el desplegable «Objeto»). Sale de data/generated.
+const generated = loadGenerated();
+if (generated.errors.length > 0) {
+  console.error("✖ data/generated no es válido: ejecuta npm run data:validate");
+  process.exit(1);
+}
+const catalogIndex = buildCatalogIndex(Object.values(generated.data).flat());
+
 const header =
   "# GENERADO por scripts/build-cms-config.ts — no lo edites a mano: cambia el script y ejecuta\n" +
   "# `npm run cms:config`.\n";
@@ -493,4 +573,5 @@
 const outDir = join(ROOT, "public", "admin");
 mkdirSync(outDir, { recursive: true });
 writeFileSync(join(outDir, "config.yml"), header + stringify(config, { lineWidth: 0 }));
-console.log("✔ public/admin/config.yml generado");
+writeFileSync(join(outDir, "catalog-index.json"), JSON.stringify(catalogIndex, null, 2) + "\n");
+console.log(`✔ public/admin/config.yml y catalog-index.json (${catalogIndex.length} objetos) generados`);
```

### 5. Scripts, Prettier y CI

- `package.json`: `"data:import": "tsx scripts/import-catalog.ts && npm run cms:config"`.
- `.prettierignore`: añadir la línea `public/admin/catalog-index.json` debajo de `public/admin/config.yml`.
- `.github/workflows/ci.yml`, paso «Configuración del editor visual al día»: cambiar la línea del `git diff` por
  ```yaml
          git diff --exit-code public/admin/config.yml public/admin/catalog-index.json || (echo "Ejecuta 'npm run cms:config' y sube los cambios" && exit 1)
  ```

### 6. Generar

1. `npm run cms:config`. Debe imprimir `✔ public/admin/config.yml y catalog-index.json (700 objetos) generados`.
2. `npm run data:schemas`. Cambia `data/schemas/item-extras.schema.json`, donde `acquisition` deja de ser obligatorio.

### 7. Documentación

- `docs/guia-colaborador.md`:
  - en «5. Qué hay en cada fichero», añadir la fila **«Armas y objetos: etiquetas para builds»**: «qué etiquetas tiene cada arma, escudo, catalizador o hechizo, para el buscador de builds; opcionalmente, cómo se consigue»;
  - añadir una sección nueva antes de «8. Guardar y qué pasa después»: **«7 bis. Etiquetar armas para las builds»**, con los pasos: (1) «Añadir objeto», (2) en «Objeto» escribir parte del nombre y elegirlo, (3) en «Etiquetas para builds» elegir una o más, (4) «Cómo conseguirlo» se puede dejar vacío, (5) guardar.
  - Avisos de esa sección:
    - cada objeto solo puede aparecer una vez;
    - las etiquetas de progresión (Gran Runa, Recuerdo…) no valen aquí;
    - si un objeto no sale en el buscador, es que aún no está importado: hay que avisar a Sergio.
- `docs/editor-visual.md`: una línea explicando el índice oculto (`public/admin/catalog-index.json`) y que se regenera con `npm run cms:config` (o con `npm run data:import`).

## Tests

- `tests/cms-index.test.ts` (nuevo):

```ts
import { describe, expect, it } from "vitest";
import { buildCatalogIndex } from "../scripts/lib/cms-index";
import type { GeneratedItem } from "../src/model";

const item = (
  id: string,
  category: GeneratedItem["category"],
  en: string,
  es?: string,
  dlc = false,
): GeneratedItem => ({
  id,
  category,
  name: es ? { en, es } : { en },
  dlc: dlc ? "sote" : "base",
  requirements: {},
});

describe("buildCatalogIndex", () => {
  it("una entrada por objeto con nombre en español e inglés, tipo y DLC, ordenada por etiqueta", () => {
    expect(
      buildCatalogIndex([
        item("moonveil", "weapon", "Moonveil", "Velo de luna"),
        item("crystal-staff", "catalyst", "Crystal Staff", "Bastón de cristal"),
        item("golden-arcs", "incantation", "Golden Arcs", undefined, true),
        item("torch", "weapon", "Torch", "Torch"),
      ]),
    ).toEqual([
      { id: "crystal-staff", label: "Bastón de cristal · Crystal Staff (catalizador)" },
      { id: "golden-arcs", label: "Golden Arcs (encantamiento, DLC)" },
      { id: "torch", label: "Torch (arma)" },
      { id: "moonveil", label: "Velo de luna · Moonveil (arma)" },
    ]);
  });
});
```

- `tests/model.test.ts`: añadir un caso que compruebe que `ItemExtraSchema` acepta `{ id: "moonveil", tags: ["magic"] }` sin `acquisition`.

## Criterios de aceptación

- [ ] `npm run check` (95 o más tests) y `npm run build` en verde.
- [ ] `public/admin/catalog-index.json` existe con 700 entradas, y la CI lo comprueba.
- [ ] **En el editor local**, con el repositorio local en Chrome o Edge (`npm run dev` → `/elden-tool/admin/index.html` → «Work with Local Repository»):
  - [ ] aparece «Armas y objetos: etiquetas para builds» y **no** aparece «Índice del catálogo»;
  - [ ] al añadir un objeto y escribir «cristal» en «Objeto», salen el Bastón de cristal y los hechizos de cristal;
  - [ ] se pueden elegir varias etiquetas, y se puede guardar sin rellenar «Cómo conseguirlo»;
  - [ ] el YAML guardado tiene solo `id` y `tags`.

  Después, **deshacer** ese cambio de prueba en `item-extras.yaml`.
- [ ] Un `item-extras` con la etiqueta `great-rune` hace fallar `npm run data:validate` (la etiqueta no es válida para builds).

## Explicación esperada

- Por qué hace falta un índice aparte (un `relation` lee un solo fichero) y por qué la colección del índice está oculta.
- Por qué `data:import` ejecuta también `cms:config` y qué comprueba la CI.
- Traza con `fichero:línea`: `npm run cms:config` → `loadGenerated()` → `buildCatalogIndex` → `catalog-index.json` → el editor carga la colección `catalogo` → el campo «Objeto» (`catalogItemField`) busca en `items.*.label` → guarda `id` en `item-extras.yaml` → `data:validate` (`integrity.ts`: el objeto existe, etiquetas válidas) → `build-data.ts` une las etiquetas al objeto en `public/data/items.*.json`.
