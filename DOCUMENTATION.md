# Elden Tool · Documentación técnica

Este documento describe la arquitectura, el modelo de datos, el motor de progresión, la calculadora de builds y el flujo de trabajo del proyecto. La descripción funcional está en [README.md](README.md).

**Alcance de la v1:** juego base de Elden Ring. El DLC *Shadow of the Erdtree* llega en la 2.0 y el modelo está preparado para añadirlo sin romper datos ni partidas guardadas.

---

## 1. Decisiones principales

| Tema | Decisión | Motivo |
| --- | --- | --- |
| Alojamiento | GitHub Pages (sitio estático) | Gratis, sin servidor, despliegue desde el propio repositorio |
| Aplicación | SPA con Vite + React + TypeScript | Mucha interactividad (filtros, estado de partida, builds); TypeScript tipa el modelo de datos de punta a punta |
| Enrutado | `HashRouter` (`/#/builds`) | GitHub Pages no reescribe rutas; con hash no hace falta el truco del `404.html` |
| Base de datos | **Documental (no relacional)**: ficheros JSON/YAML en el repositorio, compilados a JSON estático | Datos de solo lectura, pocos miles de registros, se editan a mano y se revisan en pull requests. Una BD relacional obligaría a tener servidor o a cargar SQLite en el navegador sin ganar nada |
| Integridad | Esquemas con **Zod** + script de validación en CI | Sustituye a las claves foráneas: comprueba que cada referencia (`id`) exista |
| Estado del usuario | `localStorage` + exportar/importar JSON | Funciona sin cuentas; `localStorage` admite ~5 MB frente a ~4 KB de una cookie |
| Datos numéricos | [Elden Ring Weapon Calculator](https://github.com/ThomasJClark/elden-ring-weapon-calculator) (MIT) | Extraídos de los ficheros del juego y al día (v1.17). erdb se descartó: sin cambios desde 2023 (v1.10) |
| Datos de progresión | Curados a mano | No existen en ninguna fuente estructurada |
| Idiomas | Catalán (por defecto), español e inglés | Nombres del juego oficiales en español e inglés; en catalán, el nombre en español salvo que se añada `ca` |
| Tests | Vitest (motor y calculadora), Playwright (flujos clave) | — |

Si en el futuro se añaden cuentas (v3.0), se valorará un backend gestionado (por ejemplo Supabase o Firebase) solo para el progreso de usuario; el catálogo seguirá siendo estático.

---

## 2. Estructura del repositorio

```
elden-tool/
├─ README.md
├─ DOCUMENTATION.md
├─ CLAUDE.md                    # Guía para Claude Code
├─ docs/modelo-de-datos.drawio  # Esquema visual del modelo de datos
├─ docs/editor-visual.md        # Puesta en marcha y uso del editor visual
├─ docs/guia-colaborador.md     # Guía del editor para colaboradores
├─ docs/como-funciona.md        # Explicación del código para principiantes
├─ tareas/                      # Tareas especificadas para Claude Code
├─ LICENSE                      # MIT (código)
├─ LICENSE-DATA                 # CC BY-SA 4.0 (data/curated)
├─ LICENSE-IMAGES.md            # Aviso de las imágenes del juego (no son MIT ni CC BY-SA)
├─ .github/ISSUE_TEMPLATE/      # Formulario de petición de retirada de contenido
├─ .claude/                     # Equipo de agentes (sección 12)
├─ data/
│  ├─ generated/                # Catálogo y mapa importados (no se edita a mano)
│  │  ├─ weapons.json
│  │  ├─ shields.json
│  │  ├─ sorceries.json
│  │  ├─ incantations.json
│  │  ├─ ashes-of-war.json
│  │  ├─ collectibles.json      # Semillas y lágrimas (nodos de progreso)
│  │  └─ calc-correct-graphs.json
│  ├─ curated/                  # Editado a mano (YAML)
│  │  ├─ regions.yaml
│  │  ├─ zones.yaml
│  │  ├─ bosses.yaml
│  │  ├─ events.yaml
│  │  ├─ key-items.yaml
│  │  ├─ collectibles.yaml      # Semillas Doradas, Lágrimas Sagradas
│  │  ├─ npcs.yaml              # NPC (lista ordenada de pasos de misión)
│  │  ├─ quest-steps.yaml       # Pasos de misión (nodos kind: quest-step)
│  │  ├─ endings.yaml
│  │  ├─ tags.yaml
│  │  ├─ item-extras.yaml       # Etiquetas, cómo conseguirlo, vídeo, por id de objeto
│  │  └─ builds.yaml            # Builds predefinidas
│  ├─ schemas/                  # JSON Schema generados desde Zod (autocompletado en el editor)
│  └─ i18n/
│     ├─ ca.json                # Textos de la interfaz (idioma por defecto y referencia de claves)
│     ├─ es.json
│     └─ en.json
├─ scripts/
│  ├─ lib/data.ts               # Carga y valida data/curated y data/generated
│  ├─ import-catalog.ts         # Importa armas y escudos → data/generated
│  ├─ build-data.ts             # Une generated + curated → public/data/*.json
│  ├─ validate-data.ts          # Esquemas + integridad referencial + grafo
│  ├─ export-schemas.ts         # Zod → data/schemas/*.schema.json
│  └─ build-cms-config.ts       # Genera public/admin/config.yml (editor visual)
├─ src/
│  ├─ media.ts                  # Interruptor GAME_IMAGES_ENABLED y URL de retirada
│  ├─ model/                    # Tipos, esquemas Zod e integridad (fuente de verdad)
│  ├─ engine/                   # Motor de progresión (puro, sin React)
│  ├─ progress/                 # Lógica pura de progreso: bosses, frases de condiciones
│  ├─ builds/                   # Cálculo de requisitos, escalado y AR
│  ├─ catalog/                  # Filtros de los catálogos (armas; luego armaduras), puro, sin React
│  ├─ storage/                  # localStorage, export/import, migraciones
│  ├─ data/                     # Descarga de public/data
│  ├─ state/                    # Contextos de React (datos y partida)
│  ├─ i18n/
│  ├─ pages/                    # Progreso, Ruta, Bosses, Finales, Armas, Hechizos, Builds, Ajustes
│  ├─ hooks/                    # Hooks de React reutilizables (useMediaQuery)
│  └─ components/               # Layout, GameImage (hueco con la foto del juego o el aro, con interruptor), ChoiceChips, ItemCard; weapons/ = filtros, tabla y piezas de Armes
├─ public/media/game/           # Únicas imágenes del juego (retirables de golpe)
├─ public/data/                 # JSON compilado que descarga la web (no se edita)
├─ tests/
└─ .github/workflows/
   ├─ ci.yml                    # lint + typecheck + validate-data + tests
   └─ deploy.yml                # build + publicar en GitHub Pages
```

---

## 3. Modelo de datos

Esquema visual: [`docs/modelo-de-datos.drawio`](docs/modelo-de-datos.drawio) (un solo diagrama con dos secciones: progresión, y catálogo y partida guardada). Se abre con [draw.io](https://app.diagrams.net/) o con la extensión *Draw.io Integration* de VS Code. Si cambias `src/model`, actualízalo también.

Todos los registros tienen un `id` estable en *kebab-case* (en inglés, para no depender del idioma) y un campo `name` con traducciones. Los ids son **únicos en todo el proyecto** (no solo dentro de su fichero) y nunca se reutilizan ni se renombran, porque las partidas guardadas los referencian.

Los esquemas Zod de `src/model/` son la fuente de verdad: los tipos de TypeScript se derivan de ellos (`z.infer`) y `npm run data:schemas` los exporta a JSON Schema en `data/schemas/`. Cada YAML enlaza su esquema en la primera línea (`# yaml-language-server: $schema=…`), así que VS Code con la extensión YAML autocompleta y marca errores al escribir. Los esquemas son estrictos: un campo desconocido (por ejemplo, una errata) es un error.

```ts
type Id = string;                       // "maliketh", "leyndell-royal-capital"
type Localized = { es: string; en: string; ca?: string }; // sin ca → se muestra es
type Stat = "vig" | "min" | "end" | "str" | "dex" | "int" | "fai" | "arc";
type Dlc = "base" | "sote";             // v1 solo usa "base"
```

### 3.1 Condiciones

Las condiciones son la pieza central: describen requisitos (`requires`), bloqueos (`lostIf`, `failsIf`, `blockedIf`) y lo que hay que evitar en los finales. Están pensadas para editarse con desplegables en el editor visual (sección 13), así que tienen una forma fija:

- Una **condición** es un grupo: un `mode` (`all`, se cumplen todas; `any`, basta una) y una lista `conditions`.
- Cada elemento de la lista es una **comprobación** con un `type` que decide qué otros campos lleva, o un **subgrupo** (`type: group`) con su propio `mode` y su lista.

```ts
type Condition = { mode: "all" | "any"; conditions: (Check | Group)[] };
type Group = Condition & { type: "group" };

type Check =
  | { type: "boss"; boss: Id; state: "defeated" | "alive" }
  | { type: "zone"; zone: Id; state: "reached" | "not-reached" }
  | { type: "event"; event: Id; state: "happened" | "not-happened" }
  | { type: "item"; item: Id; state: "obtained" | "not-obtained" }        // objeto clave
  | { type: "quest-step"; step: Id; state: "done" | "not-done" }
  | { type: "npc"; npc: Id; state: NpcState }
  | { type: "count"; tag: Id; gte: number }                               // p. ej. 2 Grandes Runas
  | { type: "level"; gte: number };

type NpcState = "alive" | "hostile" | "dead" | "quest-completed" | "quest-failed";
```

Ejemplo en YAML: Leyndell se puede visitar con 2 Grandes Runas y deja de ser posible al quemar el Árbol Áureo.

```yaml
requires:
  mode: all
  conditions:
    - { type: count, tag: great-rune, gte: 2 }
lostIf:
  mode: any
  conditions:
    - { type: event, event: erdtree-burned, state: happened }
```

**De dónde salen los tipos.** Revisando guías y foros sobre cómo avanzan y se rompen las misiones, los desencadenantes que aparecen son siempre de esta familia; la tabla dice cómo se modela cada uno:

| En el juego | Ejemplo | Cómo se modela |
| --- | --- | --- |
| Derrotar a un boss | Matar a Radahn adelanta las misiones de Sellen y Blaidd; matar a Rykard cierra los encargos del Volcano Manor | `type: boss` |
| Llegar a una zona (o descansar en su primer lugar de gracia) | Llegar a la Meseta Altus adelanta o cierra muchas misiones tempranas; entrar en Liurnia mueve a varios NPC | `type: zone` |
| Un evento del mundo | Quemar el Árbol Áureo; el Festival de Radahn; quemar el Árbol Sellado (DLC); Leyndell convertida en Capital Ceniza | `type: event` |
| Tener un objeto clave | Medallón de Dectus, Grandes Runas | `type: item` o `type: count` |
| Hablar hasta agotar el diálogo, dar o usar un objeto, elegir en un diálogo, invadir o invocar | Dar el Recuerdo de las crisálidas a Roderika; aceptar la oferta de Ranni; invadir para Varré | Un **paso de misión** (`quest-steps.yaml`) y `type: quest-step` |
| Estado de un NPC | Matar a un NPC; volverlo hostil al atacarlo; misión terminada | `type: npc` |
| Nivel del personaje | Recomendaciones de nivel | `type: level` |

Notas sobre los estados de NPC:

- `hostile` se puede revertir con la absolución (Rocío Celestial en la Iglesia de los Votos), así que el motor no lo trata como pérdida definitiva, solo como aviso.
- `dead` se trata como definitivo. Las fuentes no se ponen de acuerdo en si la absolución resucita a NPC muertos: queda como **dato a verificar** antes de cambiarlo.
- Muchas misiones solo avanzan si vuelves a hablar con el NPC después de un evento: eso es un paso de misión más, con el evento en su `requires`.

### 3.2 Nodos de progresión

Zonas, bosses, eventos, objetos clave, coleccionables y pasos de misión comparten una base común. Así el motor trata a todos igual.

```ts
type NodeKind = "zone" | "boss" | "event" | "key-item" | "collectible" | "quest-step";

interface ProgressNode {
  id: Id;
  kind: NodeKind;
  name: Localized;
  dlc: Dlc;
  region?: Id;
  zone?: Id;                       // dónde está (para bosses, objetos…)
  requires?: Condition;            // cuándo pasa a estar disponible
  lostIf?: Condition;              // cuándo deja de ser posible
  implies?: Id[];                  // qué se da por hecho si está completado
  tags?: Id[];                     // "great-rune", "remembrance", "golden-seed"…
  spoilerTier: 0 | 1 | 2 | 3;      // para el modo sin spoilers
  notes?: Localized;
  wikiUrl?: string;
  videoUrl?: string;
}

interface Zone extends ProgressNode {
  kind: "zone";
  recommendedLevel: [number, number];
  parent?: Id;                     // subzona (p. ej. una mazmorra dentro de una región)
}

interface Boss extends ProgressNode {
  kind: "boss";
  mandatory: boolean;
  remembrance: boolean;
  recommendedLevel: [number, number];
}
```

Ejemplos:

```yaml
# events.yaml
- id: erdtree-burned
  kind: event
  name: { es: "Quemar el Árbol Áureo", en: "Burn the Erdtree" }
  requires:
    mode: all
    conditions:
      - { type: boss, boss: fire-giant, state: defeated }
  spoilerTier: 3

# zones.yaml
- id: leyndell-royal-capital
  kind: zone
  name: { es: "Leyndell, capital del Reino", en: "Leyndell, Royal Capital" }
  recommendedLevel: [70, 90]
  requires:
    mode: all
    conditions:
      - { type: count, tag: great-rune, gte: 2 }
  lostIf:
    mode: any
    conditions:
      - { type: event, event: erdtree-burned, state: happened }
  spoilerTier: 2

# bosses.yaml
- id: maliketh
  kind: boss
  name: { es: "Maliketh, la Espada Negra", en: "Maliketh, the Black Blade" }
  zone: crumbling-farum-azula
  mandatory: true
  remembrance: true
  recommendedLevel: [110, 130]
  requires:
    mode: all
    conditions:
      - { type: event, event: erdtree-burned, state: happened }
  spoilerTier: 3
```

> Los niveles y requisitos de estos ejemplos son ilustrativos; los valores reales se curan y revisan en la fase de datos.

### 3.3 NPC y misiones

```ts
type NpcState = "alive" | "dead" | "quest-failed" | "quest-completed";

interface Npc {
  id: Id;
  name: Localized;
  questSteps: Id[];             // ids de nodos kind="quest-step", en orden
  failsIf?: Condition;          // p. ej. matar al NPC o quemar el Árbol antes de cierto paso
}
```

Cada paso de misión es un `ProgressNode` (`kind: "quest-step"`, en `quest-steps.yaml`) con un campo `npc`, `requires` (paso anterior + condiciones) y `lostIf` (punto de no retorno). La validación comprueba que cada paso aparece en `questSteps` de su NPC y viceversa.

### 3.4 Finales

```ts
interface Ending {
  id: Id;
  name: Localized;
  steps: Id[];                   // nodos a completar, en orden recomendado
  avoid: AvoidRule[];            // lo que hay que evitar
  blockedIf: Condition;          // si se cumple, el final es imposible
}

interface AvoidRule {
  condition: Condition;          // lo que NO hay que hacer
  before?: Id;                   // "evitar hasta haber completado X"
  reason: Localized;
}
```

### 3.5 Coleccionables

Las Semillas Doradas y las Lágrimas Sagradas son nodos `kind: "collectible"` con la etiqueta `golden-seed` o `sacred-tear`, su zona, su sitio (`place`) y, si la recogida da más de una, `amount`. No bloquean la historia; sirven para la ruta sugerida, el progreso y el mapa (capa «Mejoras»).

No se escriben a mano: `npm run data:locations` (`scripts/lib/collectibles.ts`) los saca de `ItemLotParam_map`/`_enemy` (objetos 10010 y 10020) y escribe `data/generated/collectibles.json`. `loadProgress` (`scripts/lib/data.ts`) los une a `collectibles.yaml` antes de comprobar la integridad y compilar.

- **Id:** `golden-seed-<lote>` / `sacred-tear-<lote>`. Cada fila tiene su bandera (`getItemFlagId`): no hay dos filas de semilla o lágrima con la misma, así que no hay recogidas duplicadas. Las filas que comparten bandera con ellas dan otros objetos en la misma recogida (recompensas de boss).
- **Zona:** la del boss curado más cercano, corregida a mano (`ZONE_FIXES`) donde fallaba: fronteras, la academia y Farum Azula, que se dibuja encima de parte de los Picos de los gigantes.
- **Nombre:** con la gracia más cercana; si se repite, con el rumbo y, si aun así se repite, numerado.

#### Recuento

| | Filas en el juego | Incluidas | Excluidas |
| --- | --- | --- | --- |
| Semillas Doradas | 44 (43 del mapa y 1 de enemigo) | 41 | 3 |
| Lágrimas Sagradas | 13 | 12 | 1 |

Las 41 semillas superan las 30 que hacen falta para llevar los frascos al máximo de cargas; las 12 lágrimas son justo las que hacen falta para +12. No hay filas del DLC. Tampoco está la semilla que se puede elegir como regalo inicial (no es un lote ni se recoge) y ninguna tienda las vende.

| Excluido | Motivo | Estado |
| --- | --- | --- |
| Lote de enemigo 40 (semilla) | Sin bandera y sin ningún NPC que lo use | Descartado |
| Lote 112200 (semilla, «Corpse - Unknown») | Sin posición en la fuente | Pendiente |
| Lote 12015997 (semilla, Ainsel) | La fuente lo coloca encima del lote 11000990, en Leyndell: la posición no es fiable | Pendiente |
| Lote 39200170 (lágrima, Precipicio en ruinas) | Sin posición; con las otras 12 ya salen las del juego | Pendiente |

#### Incluidos

| Id | Nombre | Zona | Notas |
| --- | --- | --- | --- |
| `golden-seed-10280` | Semilla Dorada · Cueva del Conocimiento | `limgrave-west` | Recompensa de boss: Espíritu del árbol ulcerado (Fringefolk Hero's Grave) |
| `golden-seed-1046360100` | Semilla Dorada · Alrededores del Fuerte de Haight | `limgrave-east` |  |
| `sacred-tear-1046380100` | Lágrima Sagrada · Tercera iglesia de Márika | `limgrave-east` |  |
| `golden-seed-101910` | Semilla Dorada · Cabaña en Colina Tormentosa | `stormhill` | Regalo de Roderika; la fuente lo sitúa en otro mapa y se pone en la Cabaña en Colina Tormentosa (si se marcha, la semilla queda en la choza) |
| `golden-seed-1041380100` | Semilla Dorada · al sur de Cabaña en Colina Tormentosa | `stormhill` |  |
| `golden-seed-1044320020` | Semilla Dorada · Muralla del castillo de Morne | `weeping-peninsula-overworld` |  |
| `sacred-tear-1041330200` | Lágrima Sagrada · Cuarta iglesia de Márika | `weeping-peninsula-overworld` |  |
| `sacred-tear-1043350100` | Lágrima Sagrada · Iglesia de peregrinación | `weeping-peninsula-overworld` |  |
| `sacred-tear-1044330100` | Lágrima Sagrada · Afueras de la aldea enfermada | `weeping-peninsula-overworld` |  |
| `golden-seed-10000730` | Semilla Dorada · Celda recóndita | `stormveil-castle` |  |
| `golden-seed-10001095` | Semilla Dorada · Torre de defensa | `stormveil-castle` |  |
| `sacred-tear-1039390000` | Lágrima Sagrada · Acantilado frente al humedal | `liurnia-south` |  |
| `golden-seed-14000990` | Semilla Dorada · Aula académica | `raya-lucaria-academy` |  |
| `golden-seed-1035460100` | Semilla Dorada · Puente en arcos de la puerta este | `liurnia-east` |  |
| `golden-seed-1036440300` | Semilla Dorada · Ruinas caídas del humedal | `liurnia-east` |  |
| `golden-seed-1037500100` | Semilla Dorada · Aldea oculta en el desfiladero | `liurnia-east` |  |
| `sacred-tear-1036490000` | Lágrima Sagrada · Iglesia de Bellum | `liurnia-east` |  |
| `sacred-tear-1037490100` | Lágrima Sagrada · Iglesia de la Inhibición | `liurnia-east` |  |
| `golden-seed-12010100` | Semilla Dorada · Cuenca de la cascada de Nokstella | `ainsel-river` |  |
| `golden-seed-1035500300` | Semilla Dorada · Nivel superior de la mansión | `liurnia-west` |  |
| `golden-seed-12020040` | Semilla Dorada · Bajo el pozo | `siofra-river` |  |
| `golden-seed-1049370020` | Semilla Dorada · Ribera al sur del pantano de Aeonia | `caelid-south` |  |
| `golden-seed-1050390100` | Semilla Dorada · Retaguardia de Sellia | `caelid-south` |  |
| `golden-seed-20161` | Semilla Dorada · Catacumbas de los caídos en guerra | `caelid-south` | Recompensa de boss: Espíritu del árbol putrefacto (War-Dead Catacombs) (fila encadenada al lote 20160) |
| `sacred-tear-1050380020` | Lágrima Sagrada · Iglesia de la Plaga | `caelid-south` |  |
| `golden-seed-1051430020` | Semilla Dorada · Gran puente de Farum | `dragonbarrow` |  |
| `golden-seed-1038510400` | Semilla Dorada · Colina frente al Árbol Áureo | `altus-plateau-overworld` |  |
| `golden-seed-1039510400` | Semilla Dorada · Cruce de caminos de Altus | `altus-plateau-overworld` |  |
| `golden-seed-1041540400` | Semilla Dorada · Desvío del camino de la iniquidad | `altus-plateau-overworld` |  |
| `golden-seed-1042500020` | Semilla Dorada · Iglesia del Árbol Áureo pequeño | `altus-plateau-overworld` | Posición aproximada (centro de la casilla) |
| `golden-seed-1042510400` | Semilla Dorada · Árbol fantasma del muro exterior (1) | `altus-plateau-overworld` |  |
| `golden-seed-1042510410` | Semilla Dorada · Árbol fantasma del muro exterior (2) | `altus-plateau-overworld` |  |
| `golden-seed-1042540400` | Semilla Dorada · Aldea del molinar | `altus-plateau-overworld` |  |
| `golden-seed-1043520400` | Semilla Dorada · al sur de Muro exterior del campo de batalla (1) | `altus-plateau-overworld` |  |
| `golden-seed-1043520410` | Semilla Dorada · al sur de Muro exterior del campo de batalla (2) | `altus-plateau-overworld` |  |
| `sacred-tear-1039520400` | Lágrima Sagrada · Puente de la iniquidad | `altus-plateau-overworld` |  |
| `sacred-tear-1040510400` | Lágrima Sagrada · Cruce de caminos de Altus | `altus-plateau-overworld` |  |
| `golden-seed-1036540400` | Semilla Dorada · Camino de la iniquidad | `mt-gelmir` |  |
| `golden-seed-1037530400` | Semilla Dorada · Hechicero primigenio Azur | `mt-gelmir` |  |
| `golden-seed-11000990` | Semilla Dorada · Muralla oeste de la capital | `leyndell-royal-capital` |  |
| `golden-seed-11001193` | Semilla Dorada · Mirador de la avenida | `leyndell-royal-capital` | Se pierde al quemar la capital |
| `golden-seed-1049520800` | Semilla Dorada · Gran elevador de Rold | `forbidden-lands` |  |
| `golden-seed-1052530800` | Semilla Dorada · Pie de la forja | `mountaintops-of-the-giants` |  |
| `golden-seed-1052570800` | Semilla Dorada · Mirador de las ruinas de Valdeneva | `mountaintops-of-the-giants` |  |
| `golden-seed-20180` | Semilla Dorada · Catacumbas de los Picos de los gigantes | `mountaintops-of-the-giants` | Recompensa de boss: Espíritu del árbol ulcerado (Giants' Mountaintop Catacombs) |
| `sacred-tear-1051530800` | Lágrima Sagrada · Iglesia del Reposo | `mountaintops-of-the-giants` |  |
| `sacred-tear-1054550800` | Lágrima Sagrada · Primera iglesia de Márika | `mountaintops-of-the-giants` |  |
| `golden-seed-1048570800` | Semilla Dorada · Ordina, ciudad litúrgica | `consecrated-snowfield` |  |
| `golden-seed-1049550800` | Semilla Dorada · Campo sacroníveo | `consecrated-snowfield` |  |
| `golden-seed-12050010` | Semilla Dorada · Desfiladero hacia el templo | `mohgwyn-palace` | La fuente da dos posiciones (~130 m); se usa la primera |
| `golden-seed-15001200` | Semilla Dorada · Sala de oración | `miquellas-haligtree` |  |
| `golden-seed-13000980` | Semilla Dorada · Lateral del Gran Puente | `crumbling-farum-azula` |  |
| `golden-seed-13000990` | Semilla Dorada · Altar del Templo del Dragón | `crumbling-farum-azula` |  |

### 3.6 Catálogo de objetos (builds)

Los datos numéricos vienen de `data/generated` y los datos editoriales de `data/curated/item-extras.yaml`. El script `build-data.ts` los une por `id`.

```ts
type ItemCategory = "weapon" | "shield" | "catalyst" | "sorcery" | "incantation" | "ash-of-war";
type Grade = "S" | "A" | "B" | "C" | "D" | "E" | "-";
type Affinity = "standard" | "heavy" | "keen" | "quality" | "fire" | "flame-art" | "lightning"
  | "sacred" | "magic" | "cold" | "poison" | "blood" | "occult";

interface CatalogItem {
  id: Id;
  category: ItemCategory;
  name: ItemName;
  dlc: Dlc;
  subtype?: string;                         // "straight-sword", "colossal-weapon"…
  requirements: Partial<Record<Stat, number>>;
  // Armas
  scaling?: Partial<Record<Stat, Grade>>;   // con mejora +0 y afinidad estándar
  scalingByAffinity?: Partial<Record<Affinity, Partial<Record<Stat, Grade>>>>;
  canInfuse?: boolean;
  upgrade?: "smithing" | "somber";
  baseDamage?: Partial<Record<"physical" | "magic" | "fire" | "lightning" | "holy", number>>;
  statusBuildup?: Partial<Record<"bleed" | "frost" | "poison" | "rot" | "sleep" | "madness" | "death", number>>;
  boosts?: BoostedSpells[];                 // hechizos que potencia: "full-moon-sorcery"…
  // Hechizos (fpCost también en las cenizas de guerra)
  groups?: BoostedSpells[];                 // familia: la potencian las armas con ese valor en boosts
  fpCost?: number;
  slots?: number;
  // Cenizas de guerra
  affinity?: Affinity;                      // la que propone la ceniza
  mountsOn?: string[];                      // subtypes de arma en los que se puede poner
  takesAsh?: boolean;                       // en armas y escudos: admiten ceniza
  // Datos curados
  tags: Id[];
  acquisition: Acquisition;
}

interface Acquisition {
  description: Localized;
  zone?: Id;
  requires?: Condition;          // se reutiliza el motor: ¿puedo conseguirlo ya?
  lostIf?: Condition;            // objetos que se pierden
  videoUrl?: string;             // YouTube, con marca de tiempo si procede
  wikiUrl?: string;
}

interface Tag {
  id: Id;
  name: Localized;
  kind: "progress" | "mechanic" | "theme" | "type" | "stat";
}

interface PresetBuild {
  id: Id;
  name: Localized;
  description: Localized;
  tags: Id[];
  items: Id[];
  suggestedStats?: Partial<Record<Stat, number>>;
}
```

El nombre de los objetos usa `ItemName`: el inglés es obligatorio (la fuente solo trae ese idioma) y `es`/`ca` son opcionales; `localizeName` (`src/i18n/translate.ts`) muestra el idioma pedido, luego el español y, si falta, el inglés. El importador rellena `es` con el nombre oficial del juego (`WeaponName.fmg` de [elden-ring-data/msg](https://github.com/elden-ring-data/msg), cruzado por el nombre inglés en `scripts/lib/names.ts`). Ese volcado es del juego base: los objetos del DLC siguen en inglés hasta que haya una fuente con su texto en español. El buscador del catálogo encuentra por el nombre mostrado, por el inglés y por el id.

`boosts` dice qué familia de hechizos potencia un catalizador (p. ej. el Cetro regio cariano, la hechicería de la luna llena). Sale de `EquipParamWeapon` (columnas `spEffectMsgId0-2`, que eligen la línea de «efecto» del menú del juego) y lo cruza `scripts/lib/boosts.ts`; los textos están en `data/i18n` con la clave `catalog.boost.<valor>`. En español son los del juego (`WeaponEffect.fmg`), salvo los 4 del DLC, que el volcado no trae: están traducidos a mano y hay que verificarlos. La acumulación de alteraciones no se repite aquí: ya está en `statusBuildup`.

Hechicerías y encantamientos (`sorceries.json`, `incantations.json`) salen de `EquipParamGoods` + `Magic` (`scripts/lib/spells.ts`). `groups` es la familia del hechizo según `Magic.subCategory1/2`; la tabla subcategoría → familia (`GROUP_BY_SUBCATEGORY` en `scripts/lib/boosts.ts`) sale de la cadena del juego arma → `residentSpEffectId` → `SpEffectParam.magicSubCategoryChange1`. Un arma potencia un hechizo si comparten valor entre `boosts` y `groups` (`src/catalog/spells.ts`): la ficha del arma lista los hechizos debajo de cada efecto y la del hechizo, las armas que lo potencian. Si el id de un hechizo coincide con el de un arma, se le añade el tipo (`beast-claw-incantation`).

Las cenizas de guerra (`ashes-of-war.json`) salen de `EquipParamGem` + `SwordArtsParam` (`scripts/lib/ashes.ts`). Un arma admite una ceniza si `takesAsh` (`EquipParamWeapon.gemMountType = 2`: quedan fuera las somber y algunas de forja normal con habilidad fija) y su `subtype` está en `mountsOn` (`canMount` en `src/catalog/ashes.ts`). Las armas en pareja y los arcos admiten ceniza aunque no cambien de afinidad. `fpCost` es el coste de L2; en posturas y disparos (L2 = 0), el del ataque que la sigue. El nombre va sin el prefijo «Ash of War:» y, si el id ya existe, lleva el sufijo `-ash-of-war`.

Las etiquetas *progress* (`great-rune`, `remembrance`, `golden-seed`…) solo se usan en nodos de progresión; las demás, solo en el catálogo. Etiquetas *mechanic* se pueden derivar en parte automáticamente (daño elemental y acumulación de estados de los datos generados). Las *theme* se asignan siempre a mano.

---

### 3.7 Mapa

`npm run data:locations` (`scripts/lib/locations.ts`) escribe en `data/generated`:

- `graces.json`: lugares de gracia, con id `grace-<flag del juego>`.
- `boss-markers.json`: dónde se pelea contra cada boss, con id `boss-<flag de derrota>`. Un boss curado lo enlaza con `marker`.
- `item-locations.json`: hasta 6 sitios por objeto, cada uno con su gracia de referencia, distancia y rumbo ya calculados.

`npm run data:tiles` descarga las casillas de imagen en `public/media/game/map/` y escribe `map-tiles.json`. Coordenadas: píxeles sobre un mapa de 10496 × 10496 (1 píxel = 1 metro), x hacia el este e y hacia el sur. La web descarga todo junto en `map.<hash>.json`, solo al abrir el mapa o una ficha.

Las etiquetas *mechanic* y *stat* del catálogo se deducen de los datos (`scripts/lib/auto-tags.ts`) y se suman a las de `item-extras.yaml`.

---

## 4. Motor de progresión

Código en `src/engine/`, sin dependencias de React, totalmente cubierto por tests.

### 4.1 Entradas

- El catálogo de nodos, NPC y finales.
- El estado del jugador: nodos marcados, estado de NPC, nivel.

### 4.2 Cierre de implicaciones

Antes de evaluar nada, se calcula el conjunto **efectivo** de nodos completados recorriendo `implies` y **todos los requisitos obligatorios** (`requiredIds`: en modo `all`, cada comprobación positiva, también las de subgrupos `all`; en modo `any`, solo si hay un único elemento) hasta un punto fijo. Así, marcar `maliketh` añade `erdtree-burned`, `fire-giant`, etc. También se deduce la zona donde está el nodo (y su zona contenedora). Los nodos deducidos se muestran en la interfaz como "deducido" para que el usuario sepa de dónde salen. Antes de marcar algo que arrastra otros nodos, o que tiene un grupo `any` sin cumplir, la web pregunta (`src/engine/mark.ts`, `planMark`).

### 4.3 Estado de cada nodo

| Estado | Regla |
| --- | --- |
| `completed` | Está en el conjunto efectivo |
| `lost` | `lostIf` se cumple y no está completado |
| `available` | `requires` se cumple, se puede entrar en su zona, y no está completado ni perdido |
| `locked` | `requires` no se cumple todavía, o su zona (o la que la contiene) está bloqueada |

El motor devuelve también el **motivo** (`explain`): qué parte de la condición falla o qué evento provocó la pérdida. Con eso se generan los mensajes "Ya no puedes: la capital quedó en cenizas al quemar el Árbol Áureo".

### 4.4 Ruta sugerida y próximos bosses

- **Ruta:** zonas `available` (más las ya alcanzadas con algo pendiente) ordenadas por distancia entre el nivel del jugador y `recommendedLevel`, priorizando las que contienen bosses obligatorios o coleccionables pendientes (`src/progress/route.ts`).
- **Se pierden:** cada comprobación de `lostIf`/`failsIf` es un desencadenante; las de un grupo `all` van juntas (`src/progress/missables.ts`). `planMark` avisa de lo que se perdería (`loses`).
- **Próximos bosses:** bosses `available`, con filtros (obligatorio, región, nivel, estado).

### 4.5 Guía de finales

Para el final elegido (`src/progress/endings.ts`):

1. Si `blockedIf` se cumple o alguno de sus pasos se ha perdido → **bloqueado**, con el motivo. Está **hecho** con todos los pasos completados y no bloqueado; como los bosses finales son comunes, además tiene que ser el elegido o tener hechos sus pasos propios.
2. **Pasos pendientes**: los `steps` no completados. Se destacan los "próximos" (`available` ya, o a una sola condición de estarlo).
3. **Riesgos**: las `avoid` cuya `condition` es alcanzable ahora (sus requisitos están cumplidos) y cuyo `before` aún no está hecho. Se ordenan por cercanía.
4. Los `lostIf` de los pasos pendientes también se muestran como riesgos ("si quemas el Árbol antes de este paso, pierdes la misión").

### 4.6 Validaciones del grafo (CI)

`validate-data.ts` (las dos últimas, en `src/engine/reachability.ts`) falla el build si:

- Una condición referencia un `id` inexistente.
- Hay ciclos en `requires` o en `implies` (se revisan por separado: "A implica B" y "B requiere A" es legítimo; en `requires` solo cuentan las comprobaciones positivas).
- Una comprobación apunta a un registro que no existe o que no es del tipo indicado (por ejemplo, `type: boss` con el id de una zona).
- Hay ids duplicados, un paso de misión no cuadra con su NPC o una etiqueta es de un tipo que no corresponde.
- Un nodo nunca puede llegar a estar disponible partiendo de una partida vacía.
- Algún final no se puede completar desde una partida vacía (se simula siguiendo sus `steps`).
- Faltan traducciones en `name`.

Las dos comprobaciones que necesitan el motor (nodos inalcanzables y finales imposibles) se añaden en la fase 1; el resto ya está en `src/model/integrity.ts`.

---

## 5. Calculadora de builds

Código en `src/builds/`.

### 5.1 Requisitos mínimos (v1.0)

- Stats mínimas = máximo de cada requisito entre los objetos seleccionados.
- A dos manos, la Fuerza efectiva es `floor(fuerza × 1.5)`; se muestra la Fuerza necesaria a una y a dos manos.
- Nivel de runas resultante a partir de la clase inicial elegida (la clase con menor nivel que cumple los mínimos se sugiere automáticamente).

### 5.2 Escalado (v1.0)

- Letras de escalado por atributo con la afinidad seleccionada (`scalingByAffinity`).
- Aviso si el objeto no admite afinidades (`canInfuse: false`) o se mejora con piedras de forja sombría.

### 5.3 Daño (AR) (v1.x)

Se implementa la fórmula del juego con los parámetros de la fuente de datos generados: daño base por mejora, coeficientes de escalado por afinidad y curvas `CalcCorrectGraph`. Se validará con una tabla de casos medidos en el juego (`tests/fixtures/ar-cases.json`).

### 5.4 Filtros por etiquetas

- Filtro AND/OR por etiquetas (por defecto OR dentro de un mismo tipo y AND entre tipos), para permitir builds mixtas como "Muerte + Congelación".
- Filtros adicionales: categoría, tipo de arma, atributo principal, "solo lo que puedo conseguir ya" (usa `acquisition.requires` con el motor de progresión).

### 5.5 Compartir

La build se serializa (nombre, ids, afinidades, cenizas de guerra, clase y «a dos manos») en JSON con claves cortas, codificado en base64url, en la URL: `/#/builds?b=…`.

---

## 6. Estado del usuario

### 6.1 Formato

```json
{
  "schemaVersion": 3,
  "app": "elden-tool",
  "dataVersion": "1.0.0",
  "updatedAt": "2026-11-19T15:00:00+01:00",
  "player": {
    "name": "Mi partida",
    "level": 72,
    "startingClass": "astrologer",
    "stats": { "vig": 30, "min": 20, "end": 15, "str": 12, "dex": 14, "int": 40, "fai": 7, "arc": 9 }
  },
  "completed": ["margit", "godrick", "rennala", "erdtree-burned"],
  "npcStates": { "ranni": "alive", "fia": "quest-failed" },
  "targetEnding": "age-of-stars",
  "build": { "name": "", "items": ["meteorite-staff", "rock-sling"], "affinities": {}, "ashes": {}, "twoHanded": false },
  "settings": { "spoilerMode": true, "language": "ca" }
}
```

Solo se guardan los nodos marcados por el usuario; los deducidos se recalculan al cargar.

### 6.2 Almacenamiento

- Guardado automático en `localStorage` (clave `elden-tool:save:v1`), con *debounce*. Todas las lecturas y escrituras van en `try/catch`: si el navegador no permite almacenamiento, la web sigue funcionando y avisa de que hay que exportar.
- **Exportar**: descarga `elden-tool-<fecha>.json`.
- **Importar**: se valida con Zod; si hay ids desconocidos se descartan y se avisa.
- Varias partidas: lista de guardados en `localStorage` (opcional en v1.0).

### 6.3 Migraciones

`src/storage/migrations.ts` contiene una función por versión (`1 → 2`, …). Al cargar un JSON antiguo se aplican en cadena. La 2.0 (DLC) añade campos sin cambiar los ids existentes.

---

## 7. Fuentes de datos y pipeline

1. `npm run data:import` descarga el fichero de Elden Ring Weapon Calculator fijado a un commit (copia en `data/raw/`).
2. `scripts/import-catalog.ts` lo convierte con `scripts/lib/regulation.ts`, añade los nombres oficiales en español (`scripts/lib/names.ts`) y los hechizos que potencia cada catalizador (`scripts/lib/boosts.ts`), lo valida y escribe `data/generated/weapons.json` y `shields.json`. Los hechizos (`scripts/lib/spells.ts`) y las cenizas de guerra (`scripts/lib/ashes.ts`) salen de los parámetros del juego.
3. Los datos curados se escriben a mano en `data/curated/*.yaml`, usando como referencia la [Elden Ring Wiki de wiki.gg](https://eldenring.wiki.gg/) (CC BY-SA 4.0). Los textos se redactan con palabras propias y se enlaza a la fuente.
4. `scripts/build-data.ts` une ambas partes y escribe `public/data/*.json` (un fichero por colección, minificado, con hash en el nombre para la caché) y `public/data/manifest.json`, que indica la versión de datos y el nombre de cada fichero. Colecciones: `regions`, `nodes` (todos los nodos de progresión), `npcs`, `endings`, `tags`, `items` (catálogo ya unido) y `builds`.
5. `scripts/validate-data.ts` valida todo (sección 4.6).

**No se usa** contenido de Fextralife (licencia propia, no abierta) ni se redistribuyen ficheros del juego. No se scrapea wiki.gg sin permiso de sus administradores.

Volumen estimado para la v1: ~60 zonas y subzonas, ~40 bosses principales (más opcionales), ~20 eventos, ~15 misiones de NPC, 6 finales, 42 coleccionables, ~300 armas, ~150 hechizos y encantamientos.

---

## 8. Interfaz

| Ruta | Página |
| --- | --- |
| `/#/` | Inicio: resumen de la partida, próximos pasos y riesgos del final elegido |
| `/#/progress` | Marcar bosses, eventos, objetos clave, NPC y coleccionables |
| `/#/route` | Ruta sugerida por zonas |
| `/#/bosses` | Lista de bosses por región y zona, con requisitos y casilla de derrotado |
| `/#/map` | Mapa interactivo con capas, búsqueda y filtros en la URL |
| `/#/endings` | Elegir final y ver pasos, riesgos y bloqueos |
| `/#/missables` | Lo que se pierde si no se hace a tiempo |
| `/#/weapons` | Armas: armas, escudos y catalizadores con filtros en la URL |
| `/#/weapons/<id>` | Ficha de un arma con escalado por afinidad, efectos y los hechizos que potencia |
| `/#/spells` | Hechicerías y encantamientos (búsqueda y tipo en la URL) |
| `/#/spells/<id>` | Ficha de un hechizo con las armas que lo potencian |
| `/#/ashes` | Cenizas de guerra (búsqueda, afinidad y tipo de arma en la URL) |
| `/#/ashes/<id>` | Ficha de una ceniza: dónde está y en qué tipos de arma se pone |
| `/#/builds` | Constructor de builds |
| `/#/settings` | Idioma (catalán, español, inglés), modo sin spoilers, exportar/importar |

- Diseño *mobile first*, tema oscuro y claro, accesible (contraste AA, navegación por teclado).
- **Modo sin spoilers**: los nodos `locked` con `spoilerTier` mayor que el progreso actual se muestran como "???", igual que los NPC de nivel superior sin ningún paso hecho (y sus pasos). Lo mismo en Progreso, Bosses, Mapa, «Dónde está» y el aviso de requisitos (`src/progress/spoilers.ts`), con un botón para revelar; lo revelado no se guarda. Las gracias y los objetos no tienen nivel de spoiler y no se ocultan.
- Imágenes del juego: solo desde `public/media/game/`, con el interruptor `GAME_IMAGES_ENABLED`. Iconos de interfaz propios o de una librería libre.
- Los vídeos se enlazan, no se incrustan, para no cargar YouTube por defecto.

---

## 9. Desarrollo, CI y despliegue

```bash
npm install
npm run dev             # genera public/data y arranca el servidor local
npm run data:validate   # esquemas + integridad
npm run data:schemas    # regenera data/schemas tras cambiar src/model
npm test                # Vitest
npm run check           # lint + typecheck + data:validate + tests
npm run test:e2e        # build y tests en el navegador (Playwright); la primera vez: npx playwright install chromium
npm run build           # build de producción
```

**Versión de la aplicación.** El número que se ve en el pie sale del campo `"version"` de `package.json` (Vite lo inyecta como `__APP_VERSION__` y se lee desde `src/appInfo.ts`). Para publicar una versión nueva: `npm version patch` (correcciones), `npm version minor` (funciones nuevas) o `npm version major` (cambios incompatibles). Ese comando cambia `package.json` y crea un commit y una etiqueta de git.

- **ci.yml** (en cada pull request y push a `main`): lint (ESLint + Prettier), `tsc -b`, `data:validate`, comprobación de que `data/schemas` está al día, tests y build.
- **Tests en el navegador** (`e2e/`, `playwright.config.ts`): Chromium a 1300 y 390 px contra `vite preview` del build, en los puertos 4173 y 4174. El segundo sirve un build en modo `no-images` (`vite.config.ts` pone `GAME_IMAGES_ENABLED` a `false`) para comprobar que no se pide ninguna imagen del juego. No entran en `npm run check`; en `ci.yml` van en un trabajo aparte, `e2e`, que sube el informe si falla.
- **deploy.yml** (en cada push a `main`): build y publicación con `actions/deploy-pages`. En `vite.config.ts`, `base: "/elden-tool/"` (nombre del repositorio). Hay que activar Pages en el repositorio con *Source: GitHub Actions*.
- Versiones: Node 22, Vite 8, React 19, Zod 4, Vitest 5, ESLint 10, TypeScript 5.9.
- Versionado semántico; `dataVersion` en el JSON del usuario indica con qué datos se guardó.

---

## 10. Licencias y avisos

- Código: **MIT** (`LICENSE`).
- Datos curados (`data/curated`): **CC BY-SA 4.0** (`LICENSE-DATA`), compatible con la wiki de wiki.gg.
- Datos generados: derivados del juego mediante Elden Ring Weapon Calculator (MIT, aviso en `data/generated/NOTICE.md`); se publican solo los valores necesarios.
- Imágenes del juego (public/media/game/): propiedad de FromSoftware / Bandai Namco, fuera de las licencias del proyecto, con aviso en el pie y mecanismo de retirada (LICENSE-IMAGES.md).
- Pie de la web: aviso de no afiliación con FromSoftware ni Bandai Namco y créditos a Elden Ring Weapon Calculator y wiki.gg.
- Sin anuncios ni monetización.

---

## 11. Plan de trabajo

| Fase | Contenido |
| --- | --- |
| 0 | Esqueleto del repo, esquemas Zod, pipeline de datos, CI y despliegue vacío en Pages |
| 1 | Motor de progresión con tests; datos de Necrolimbo como prueba de concepto |
| 2 | Resto de regiones del juego base, bosses, eventos, objetos clave, coleccionables |
| 3 | NPC, misiones y los 6 finales; guía de finales y lista de cosas que se pierden |
| 4 | Catálogo importado (armas y escudos hechos en TAREA-002), etiquetas, constructor de builds y builds predefinidas |
| 5 | Pulido: modo sin spoilers, revisión de traducciones, accesibilidad → **v1.0** |
| 2.0 | *Shadow of the Erdtree* (incluye Bendición del Scaduárbol como eje de progresión) |

---

## 12. Equipo de agentes (Claude Code)

El comando `/tarea <descripción>` ejecuta una tarea de principio a fin con cuatro subagentes definidos en `.claude/agents/`:

| Agente | Modelo | Papel | Herramientas |
| --- | --- | --- | --- |
| `explorador` | Haiku | Lee el proyecto y devuelve ficheros, tipos y convenciones relevantes | Solo lectura |
| `planificador` | Opus | Diseña el plan con pasos, tests y criterios de aceptación; lo guarda en `.claude/work/<slug>/plan.md` | Lectura + escribir el plan |
| `implementador` | Sonnet | Aplica el plan y deja `npm run check` en verde | Lectura, edición y terminal |
| `revisor` | Opus | Revisa el diff contra el plan y las reglas; veredicto APROBADO o CAMBIOS | Lectura y terminal, no edita |

El orquestador (`.claude/commands/tarea.md`) solo coordina: si el plan tiene preguntas para el usuario se detiene a preguntar; si el revisor pide cambios, vuelve al implementador, con un máximo de 3 rondas. Nunca hace commit. Las reglas que todos siguen están en `CLAUDE.md`.

Los agentes también se pueden invocar por separado (por ejemplo, "usa el revisor para revisar mis cambios").

---

## 13. Editor visual de datos

Para que colaboradores sin conocimientos de programación puedan editar `data/curated`, la web incluye un editor en `/admin/` hecho con [Sveltia CMS](https://sveltiacms.app/) (versión fijada en `public/admin/index.html`). Guía completa de puesta en marcha y uso: [`docs/editor-visual.md`](docs/editor-visual.md).

- **Sin servidor propio**: el editor lee y escribe los YAML en el repositorio de GitHub con la cuenta de quien edita. Solo pueden guardar los colaboradores con permiso de escritura.
- **Revisión obligatoria**: `publish_mode: editorial_workflow` guarda cada cambio como pull request; con la rama `main` protegida (1 aprobación + CI en verde), nada se publica sin el visto bueno del responsable.
- **Inicio de sesión**: con token personal de GitHub (sin infraestructura) o con OAuth mediante Sveltia CMS Authenticator en Cloudflare Workers (el secreto vive en Cloudflare, nunca en el repositorio).
- **Condiciones con desplegables**: cada condición es un grupo (`mode` + lista); el botón (+) ofrece los tipos de la sección 3.1, y cada tipo muestra solo sus campos (por ejemplo, *NPC* → lista de NPC → estado). Admite un nivel de subgrupo.
- **Configuración generada**: `public/admin/config.yml` sale de `scripts/build-cms-config.ts` (`npm run cms:config`), que toma las opciones de las constantes de `src/model`; así el editor no se desincroniza del modelo. La CI comprueba que está al día.
- **Limitaciones**: el editor reescribe los YAML y elimina sus comentarios; `item-extras.yaml` y `builds.yaml` se incorporan en la fase 4.
