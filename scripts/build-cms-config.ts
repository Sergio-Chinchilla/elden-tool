/**
 * Genera la configuración del editor visual (Sveltia CMS): public/admin/config.yml
 *
 * Por qué se genera en lugar de escribirse a mano:
 *   - Las opciones de los desplegables (estados de un NPC, tipos de condición, DLC…) salen de las
 *     mismas constantes que usan los esquemas Zod de src/model. Si el modelo cambia, el editor
 *     cambia con él y no se desincronizan.
 *   - El bloque de "condiciones" se repite en muchos sitios (requires, lostIf, failsIf, blockedIf…):
 *     aquí se define una vez como función.
 *
 * Uso: npm run cms:config  (la CI comprueba que el fichero está al día)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { stringify } from "yaml";
import {
  BOSS_STATES,
  CONDITION_MODES,
  EVENT_STATES,
  ITEM_STATES,
  NPC_STATES,
  QUEST_STEP_STATES,
  TAG_KINDS,
  ZONE_STATES,
  type ConditionMode,
  type NpcState,
  type TagKind,
} from "../src/model";
import { buildCatalogIndex, buildMapIndexes } from "./lib/cms-index";
import { ROOT, loadGenerated, loadMap } from "./lib/data";

// ---------------------------------------------------------------------------
// Ajustes del repositorio y del inicio de sesión
// ---------------------------------------------------------------------------

const REPO = "Sergio-Chinchilla/elden-tool";

/**
 * URL del autenticador OAuth (Sveltia CMS Authenticator en Cloudflare Workers).
 * Vacía: solo se puede entrar con un token personal de GitHub (no necesita montar nada).
 * Con URL: además aparece el botón "Iniciar sesión con GitHub". Ver docs/editor-visual.md.
 */
const AUTH_BASE_URL = "";

// ---------------------------------------------------------------------------
// Textos de los desplegables
// ---------------------------------------------------------------------------

/** Convierte una lista de valores en opciones { label, value } con la etiqueta en español. */
function options<T extends string>(values: readonly T[], labels: Record<T, string>) {
  return values.map((value) => ({ label: labels[value], value }));
}

const MODE_LABELS: Record<ConditionMode, string> = {
  all: "Se tienen que cumplir todas",
  any: "Basta con que se cumpla una",
};
const BOSS_LABELS = { defeated: "Derrotado", alive: "Sin derrotar todavía" };
const ZONE_LABELS = { reached: "Alcanzada", "not-reached": "Sin alcanzar todavía" };
const EVENT_LABELS = { happened: "Ha ocurrido", "not-happened": "No ha ocurrido todavía" };
const ITEM_LABELS = { obtained: "Conseguido", "not-obtained": "Sin conseguir todavía" };
const STEP_LABELS = { done: "Hecho", "not-done": "Sin hacer todavía" };
const NPC_LABELS: Record<NpcState, string> = {
  alive: "Vivo (amistoso)",
  hostile: "Hostil (se arregla con Rocío Celestial)",
  dead: "Muerto",
  "quest-completed": "Misión completada",
  "quest-failed": "Misión fallida",
};
const TAG_KIND_LABELS: Record<TagKind, string> = {
  progress: "Progresión (Grandes Runas, Semillas Doradas…)",
  mechanic: "Mecánica (fuego, sangrado…)",
  theme: "Temática",
  type: "Tipo de objeto",
  stat: "Atributo",
};

// ---------------------------------------------------------------------------
// Piezas reutilizables
// ---------------------------------------------------------------------------

type Field = Record<string, unknown>;

/** Desplegable que apunta a los registros de otro fichero de datos (por id). */
function relation(name: string, label: string, file: string, extra: Field = {}): Field {
  return {
    name,
    label,
    widget: "relation",
    collection: "datos",
    file,
    value_field: "items.*.id",
    display_fields: ["{{items.*.name.es}}"],
    search_fields: ["items.*.name.es", "items.*.id"],
    ...extra,
  };
}

function localized(name: string, label: string, extra: Field = {}): Field {
  return {
    name,
    label,
    widget: "object",
    ...extra,
    fields: [
      { name: "es", label: "Español (nombre oficial)", widget: "string" },
      { name: "en", label: "Inglés (nombre oficial)", widget: "string" },
      {
        name: "ca",
        label: "Catalán (opcional; si falta se usa el español)",
        widget: "string",
        required: false,
      },
    ],
  };
}

const idField: Field = {
  name: "id",
  label: "Identificador",
  widget: "string",
  hint: "En inglés, minúsculas y guiones (p. ej. godricks-great-rune). No se cambia nunca una vez creado.",
  pattern: ["^[a-z0-9]+(-[a-z0-9]+)*$", "Solo minúsculas, números y guiones; sin espacios"],
};

const dlcField: Field = {
  name: "dlc",
  label: "Contenido",
  widget: "select",
  options: [
    { label: "Juego base", value: "base" },
    { label: "Shadow of the Erdtree", value: "sote" },
  ],
  default: "base",
};

const spoilerField: Field = {
  name: "spoilerTier",
  label: "Nivel de spoiler",
  widget: "select",
  options: [
    { label: "0 · Ninguno", value: 0 },
    { label: "1 · Leve", value: 1 },
    { label: "2 · Medio", value: 2 },
    { label: "3 · Final del juego", value: 3 },
  ],
  default: 0,
};

const levelRangeField: Field = {
  name: "recommendedLevel",
  label: "Nivel recomendado [mínimo, máximo]",
  widget: "list",
  field: { name: "level", label: "Nivel", widget: "number", value_type: "int", min: 1, max: 713 },
  min: 2,
  max: 2,
};

const urlFields: Field[] = [
  { name: "wikiUrl", label: "Enlace a la wiki (opcional)", widget: "string", required: false },
  { name: "videoUrl", label: "Enlace a un vídeo (opcional)", widget: "string", required: false },
];

/** Imagen del juego opcional. Se sube a public/media/game/ (ver LICENSE-IMAGES.md). */
const imageField: Field = {
  name: "image",
  label: "Imagen del juego (opcional)",
  widget: "object",
  required: false,
  collapsed: true,
  hint: "Solo imágenes del juego. Indica siempre de qué página la has sacado.",
  fields: [
    {
      name: "src",
      label: "Imagen",
      widget: "image",
      media_folder: "/public/media/game",
      public_folder: "/elden-tool/media/game",
      choose_url: false,
    },
    { name: "source", label: "Sacada de (URL de la página)", widget: "string" },
  ],
};

// --- Condiciones -----------------------------------------------------------

/** Tipos de comprobación que se pueden añadir con el botón (+) de una condición. */
function checkTypes(): Field[] {
  const stateSelect = <T extends string>(
    values: readonly T[],
    labels: Record<T, string>,
    first: T,
  ): Field => ({
    name: "state",
    label: "Estado",
    widget: "select",
    options: options(values, labels),
    default: first,
  });
  return [
    {
      name: "boss",
      label: "Boss",
      summary: "Boss {{fields.boss}}: {{fields.state}}",
      fields: [relation("boss", "Boss", "bosses"), stateSelect(BOSS_STATES, BOSS_LABELS, "defeated")],
    },
    {
      name: "npc",
      label: "NPC",
      summary: "NPC {{fields.npc}}: {{fields.state}}",
      fields: [relation("npc", "NPC", "npcs"), stateSelect(NPC_STATES, NPC_LABELS, "dead")],
    },
    {
      name: "zone",
      label: "Zona",
      summary: "Zona {{fields.zone}}: {{fields.state}}",
      fields: [relation("zone", "Zona", "zones"), stateSelect(ZONE_STATES, ZONE_LABELS, "reached")],
    },
    {
      name: "event",
      label: "Evento del mundo",
      summary: "Evento {{fields.event}}: {{fields.state}}",
      fields: [relation("event", "Evento", "events"), stateSelect(EVENT_STATES, EVENT_LABELS, "happened")],
    },
    {
      name: "item",
      label: "Objeto clave",
      summary: "Objeto {{fields.item}}: {{fields.state}}",
      fields: [
        relation("item", "Objeto clave", "key-items"),
        stateSelect(ITEM_STATES, ITEM_LABELS, "obtained"),
      ],
    },
    {
      name: "quest-step",
      label: "Paso de misión",
      summary: "Paso {{fields.step}}: {{fields.state}}",
      fields: [
        relation("step", "Paso de misión", "quest-steps", {
          hint: "Hablar con alguien, darle o usar un objeto, elegir en un diálogo, invadir…",
        }),
        stateSelect(QUEST_STEP_STATES, STEP_LABELS, "done"),
      ],
    },
    {
      name: "count",
      label: "Cantidad de una etiqueta",
      summary: "Al menos {{fields.gte}} × {{fields.tag}}",
      fields: [
        relation("tag", "Etiqueta", "tags", { hint: "Solo etiquetas de progresión (p. ej. Gran Runa)" }),
        { name: "gte", label: "Como mínimo", widget: "number", value_type: "int", min: 1, default: 1 },
      ],
    },
    {
      name: "level",
      label: "Nivel del personaje",
      summary: "Nivel {{fields.gte}} o más",
      fields: [{ name: "gte", label: "Nivel mínimo", widget: "number", value_type: "int", min: 1, max: 713 }],
    },
  ];
}

const modeField: Field = {
  name: "mode",
  label: "Cómo se combinan",
  widget: "select",
  options: options(CONDITION_MODES, MODE_LABELS),
  default: "all",
};

/**
 * Campo de condición: "cómo se combinan" + lista de comprobaciones con el botón (+).
 * Se permite un nivel de subgrupo para casos como "(A y B) o C".
 */
function condition(name: string, label: string, hint: string, required = false): Field {
  const group: Field = {
    name: "group",
    label: "Subgrupo de condiciones",
    summary: "Subgrupo ({{fields.mode}})",
    fields: [
      modeField,
      { name: "conditions", label: "Condiciones del subgrupo", widget: "list", min: 1, types: checkTypes() },
    ],
  };
  return {
    name,
    label,
    hint,
    widget: "object",
    required,
    collapsed: "auto",
    fields: [
      modeField,
      {
        name: "conditions",
        label: "Condiciones",
        label_singular: "condición",
        widget: "list",
        // Si el bloque está activado, tiene que llevar al menos una condición
        min: 1,
        types: [...checkTypes(), group],
      },
    ],
  };
}

const requiresField = condition(
  "requires",
  "Requisitos (cuándo pasa a estar disponible)",
  "Déjalo vacío si está disponible desde el principio.",
);
const lostIfField = condition(
  "lostIf",
  "Se pierde si…",
  "Puntos de no retorno: lo que hace que ya no se pueda conseguir o hacer.",
);

// --- Etiquetas de builds (item-extras) ---------------------------------------

/** Desplegable que lee uno de los índices generados (catálogo, gracias o puntos de boss). */
const indexField = (name: string, label: string, file: string, hint: string, required: boolean): Field => ({
  name,
  label,
  hint,
  widget: "relation",
  required,
  collection: "catalogo",
  file,
  value_field: "items.*.id",
  display_fields: ["{{items.*.label}}"],
  search_fields: ["items.*.label", "items.*.id"],
});

/** Desplegable de un objeto del catálogo (armas, escudos, catalizadores y hechizos), con buscador. */
const catalogItemField: Field = {
  name: "id",
  label: "Objeto",
  hint: "Escribe parte del nombre (en español o en inglés) para buscarlo.",
  widget: "relation",
  collection: "catalogo",
  file: "indice",
  value_field: "items.*.id",
  display_fields: ["{{items.*.label}}"],
  search_fields: ["items.*.label", "items.*.id"],
};

const itemExtraFields: Field[] = [
  catalogItemField,
  relation("tags", "Etiquetas para builds", "tags", {
    multiple: true,
    min: 1,
    hint: "Solo etiquetas de mecánica, temática, tipo o atributo (las de progresión no valen aquí).",
  }),
  {
    name: "acquisition",
    label: "Cómo conseguirlo (opcional)",
    widget: "object",
    required: false,
    collapsed: true,
    fields: [
      localized("description", "Descripción"),
      relation("zone", "Zona donde se consigue", "zones", { required: false }),
      indexField(
        "grace",
        "Gracia más cercana",
        "gracias",
        "Solo si la web todavía no sabe dónde está.",
        false,
      ),
      condition("requires", "Requisitos", "Lo que hay que haber hecho antes de poder conseguirlo."),
      condition("lostIf", "Se pierde si…", "Lo que hace que ya no se pueda conseguir."),
      ...urlFields,
    ],
  },
];

// --- Campos comunes de los nodos de progresión -----------------------------

function nodeFields(kind: string, extra: Field[], zoneRequired = false): Field[] {
  return [
    idField,
    { name: "kind", widget: "hidden", default: kind },
    localized("name", "Nombre"),
    dlcField,
    relation("region", "Región", "regions", { required: false }),
    relation("zone", "Zona donde está", "zones", { required: zoneRequired }),
    ...extra,
    requiresField,
    lostIfField,
    {
      name: "implies",
      label: "Implica (avanzado)",
      widget: "list",
      required: false,
      hint: "Ids de otros nodos que se dan por hechos al completar este. Normalmente vacío.",
    },
    relation("tags", "Etiquetas", "tags", { multiple: true, required: false }),
    spoilerField,
    localized("notes", "Notas (opcional)", { required: false }),
    ...urlFields,
    imageField,
  ];
}

/** Un fichero de data/curated editado como una lista (cada elemento es un registro). */
function dataFile(
  name: string,
  label: string,
  singular: string,
  fields: Field[],
  summary = "{{fields.name.es}}",
) {
  return {
    name,
    label,
    file: `data/curated/${name}.yaml`,
    fields: [
      {
        // Mismo nombre en todos los ficheros: los desplegables apuntan a "items.*.id" del fichero elegido
        name: "items",
        label,
        label_singular: singular,
        widget: "list",
        root: true,
        collapsed: true,
        summary,
        fields,
      },
    ],
  };
}

/** Un índice generado (solo lectura) de public/admin. */
function indexFile(name: string, label: string, file: string) {
  return {
    name,
    label,
    file: `public/admin/${file}`,
    format: "json",
    fields: [
      {
        name: "items",
        label: "Objetos",
        widget: "list",
        root: true,
        fields: [
          { name: "id", label: "Id", widget: "string" },
          { name: "label", label: "Nombre", widget: "string" },
        ],
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Configuración completa
// ---------------------------------------------------------------------------

const config = {
  backend: {
    name: "github",
    repo: REPO,
    branch: "main",
    ...(AUTH_BASE_URL ? { base_url: AUTH_BASE_URL } : {}),
    auth_methods: AUTH_BASE_URL ? ["oauth", "token"] : ["token"],
    commit_messages: {
      update: "Datos: actualizar {{collection}} «{{slug}}» (editor)",
      create: "Datos: crear {{collection}} «{{slug}}» (editor)",
      delete: "Datos: borrar {{collection}} «{{slug}}» (editor)",
    },
  },
  // Cada cambio se guarda en una pull request; tú la revisas y la fusionas en GitHub.
  publish_mode: "editorial_workflow",
  app_title: "Elden Tool · Editor de datos",
  site_url: "https://sergio-chinchilla.github.io/elden-tool/",
  // Obligatorio para Sveltia aunque de momento no se suben imágenes (el proyecto no usa recursos del juego)
  media_folder: "public/media",
  public_folder: "/elden-tool/media",
  output: { omit_empty_optional_fields: true },
  collections: [
    {
      name: "datos",
      label: "Datos del juego",
      files: [
        dataFile("regions", "Regiones", "región", [
          idField,
          localized("name", "Nombre"),
          dlcField,
          { name: "order", label: "Orden en el mapa", widget: "number", value_type: "int", min: 0 },
          spoilerField,
        ]),
        dataFile(
          "zones",
          "Zonas",
          "zona",
          nodeFields("zone", [
            levelRangeField,
            relation("parent", "Zona contenedora", "zones", { required: false }),
          ]),
        ),
        dataFile(
          "bosses",
          "Bosses",
          "boss",
          nodeFields(
            "boss",
            [
              {
                name: "mandatory",
                label: "Obligatorio para acabar el juego",
                widget: "boolean",
                default: false,
              },
              indexField("marker", "Punto en el mapa", "puntos-boss", "Dónde se pelea contra él.", false),
              { name: "remembrance", label: "Da un Recuerdo", widget: "boolean", default: false },
              levelRangeField,
            ],
            true,
          ),
        ),
        dataFile("events", "Eventos del mundo", "evento", nodeFields("event", [])),
        dataFile("key-items", "Objetos clave", "objeto clave", nodeFields("key-item", [])),
        dataFile(
          "collectibles",
          "Coleccionables",
          "coleccionable",
          // Las semillas y lágrimas no están aquí: se importan (data/generated/collectibles.json).
          nodeFields(
            "collectible",
            [
              {
                name: "amount",
                label: "Cuántas da",
                widget: "number",
                value_type: "int",
                min: 2,
                required: false,
              },
            ],
            true,
          ),
        ),
        dataFile(
          "quest-steps",
          "Pasos de misión",
          "paso de misión",
          nodeFields("quest-step", [relation("npc", "NPC al que pertenece", "npcs")]),
        ),
        dataFile("npcs", "NPC", "NPC", [
          idField,
          localized("name", "Nombre"),
          dlcField,
          relation("questSteps", "Pasos de su misión (en orden)", "quest-steps", {
            multiple: true,
            required: false,
          }),
          condition(
            "failsIf",
            "Su misión falla si…",
            "Por ejemplo: matarlo, o quemar el Árbol antes de cierto paso.",
          ),
          spoilerField,
          urlFields[0]!,
          imageField,
        ]),
        dataFile(
          "item-extras",
          "Armas y objetos: etiquetas para builds",
          "objeto",
          itemExtraFields,
          "{{fields.id}}",
        ),
        dataFile("endings", "Finales", "final", [
          idField,
          localized("name", "Nombre"),
          dlcField,
          {
            name: "steps",
            label: "Pasos (ids de nodos, en orden)",
            widget: "list",
            min: 1,
            hint: "Ids de bosses, eventos, objetos o pasos de misión que hay que completar.",
          },
          {
            name: "avoid",
            label: "Qué evitar",
            label_singular: "cosa a evitar",
            widget: "list",
            required: false,
            summary: "{{fields.reason.es}}",
            fields: [
              condition("condition", "Lo que NO hay que hacer", "", true),
              {
                name: "before",
                label: "Hasta haber completado (id, opcional)",
                widget: "string",
                required: false,
              },
              localized("reason", "Por qué"),
            ],
          },
          condition("blockedIf", "El final es imposible si…", "", true),
          spoilerField,
        ]),
        dataFile(
          "tags",
          "Etiquetas",
          "etiqueta",
          [
            idField,
            localized("name", "Nombre"),
            { name: "kind", label: "Tipo", widget: "select", options: options(TAG_KINDS, TAG_KIND_LABELS) },
          ],
          "{{fields.name.es}} ({{fields.kind}})",
        ),
      ],
    },
    {
      // Solo para el desplegable «Objeto» de item-extras: oculta y sin poder editarla.
      name: "catalogo",
      label: "Índice del catálogo (generado)",
      hide: true,
      files: [
        indexFile("indice", "Índice del catálogo", "catalog-index.json"),
        indexFile("gracias", "Lugares de gracia", "graces-index.json"),
        indexFile("puntos-boss", "Puntos de boss", "boss-markers-index.json"),
      ],
    },
  ],
};

// Índice del catálogo (lo lee el desplegable «Objeto»). Sale de data/generated.
const generated = loadGenerated();
const map = loadMap();
if (generated.errors.length + map.errors.length > 0) {
  console.error("✖ data/generated no es válido: ejecuta npm run data:validate");
  process.exit(1);
}
const catalogIndex = buildCatalogIndex(Object.values(generated.data).flat());
const mapIndexes = buildMapIndexes(map.data);

const header =
  "# GENERADO por scripts/build-cms-config.ts — no lo edites a mano: cambia el script y ejecuta\n" +
  "# `npm run cms:config`.\n";

const outDir = join(ROOT, "public", "admin");
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "config.yml"), header + stringify(config, { lineWidth: 0 }));
const writeIndex = (file: string, list: unknown[]) =>
  writeFileSync(join(outDir, file), JSON.stringify(list, null, 2) + "\n");
writeIndex("catalog-index.json", catalogIndex);
writeIndex("graces-index.json", mapIndexes.graces);
writeIndex("boss-markers-index.json", mapIndexes.bossMarkers);
console.log(`✔ public/admin/config.yml y 3 índices generados (${catalogIndex.length} objetos)`);
