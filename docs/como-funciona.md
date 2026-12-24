# Cómo funciona Elden Tool (explicación para principiantes)

Este documento explica el código del proyecto a alguien que sabe programar pero no conoce TypeScript, React ni Vite. Primero da el vocabulario mínimo y después recorre, paso a paso y con `fichero:línea`, qué se ejecuta en cada situación.

Estado a diciembre de 2026: **fase 0 terminada**. Hay esqueleto, modelo de datos, pipeline de datos, guardado de partida, traducciones, editor visual y CI/despliegue. Las funciones de la guía (progreso, ruta, bosses, finales, builds) llegan a partir de la fase 1; por eso las páginas dicen "En construcció".

---

## 1. Qué tipo de aplicación es

Una **web estática**: no hay servidor propio ni base de datos. GitHub Pages sirve unos ficheros (HTML, JavaScript, CSS y JSON) y **todo se ejecuta en el navegador** del visitante. La partida del usuario se guarda en su propio navegador (`localStorage`) y se puede exportar a un fichero.

| Herramienta | Para qué | Equivalente si vienes de otro lenguaje |
| --- | --- | --- |
| **Node.js / npm** | Ejecutar herramientas y scripts en tu ordenador; `npm` instala librerías | `pip`, `maven`, `cargo` |
| **TypeScript** | JavaScript con tipos; se comprueba antes de ejecutar y se convierte en JavaScript | Java/C# en tipado, pero sin máquina virtual |
| **Vite** | Servidor de desarrollo (`npm run dev`) y empaquetador para producción (`npm run build`) | El "compilador + servidor local" |
| **React** | Construir la interfaz con componentes que se redibujan solos cuando cambian los datos | Plantillas reactivas |
| **Zod** | Describir la forma de los datos y validarlos al leerlos | Esquemas de validación / DTO con validación |
| **Vitest** | Tests | JUnit, pytest |

## 2. Vocabulario mínimo de TypeScript y React

Solo lo que aparece en este proyecto.

**TypeScript / JavaScript moderno**

- `import { a } from "./b"` / `export function a()` — módulos: cada fichero exporta lo que otros pueden usar.
- `import type { X }` — importa solo un tipo; desaparece al compilar.
- `const x = …` (no se reasigna) / `let x = …` (sí). Siempre `const` salvo necesidad.
- `(a, b) => a + b` — función flecha (función anónima).
- `{ ...obj, campo: 1 }` — copia un objeto cambiando un campo. Se usa mucho porque en React **no se modifican objetos, se crean copias**.
- `obj?.campo` — "si `obj` existe, dame `campo`; si no, `undefined`". `a ?? b` — "`a`, o `b` si `a` es `null`/`undefined`".
- `async function f()` / `await promesa` — código asíncrono (esperar una descarga sin bloquear). `Promise.all([...])` espera varias a la vez.
- `type X = …` e `interface X { … }` — describen formas de datos. **Solo existen para el compilador**: no generan código.
- `z.infer<typeof Esquema>` — "el tipo TypeScript que corresponde a este esquema Zod". Así el tipo y la validación nunca se contradicen.
- `as const` — "trata esta lista como valores fijos", para que `["ca", "es", "en"]` dé el tipo `"ca" | "es" | "en"`.
- `x!` — "confía en mí, no es `null`".

**React**

- **Componente**: una función que devuelve lo que se pinta. Su nombre empieza por mayúscula (`function Layout() { … }`).
- **JSX**: el HTML dentro del código (`<p>{texto}</p>`). Lo que va entre `{}` es JavaScript. Se usa `className` en vez de `class`.
- **Props**: los parámetros de un componente (`<PlaceholderPage titleKey="nav.progress" descriptionKey="section.progress" />`).
- **Estado** (`useState`): una variable que, al cambiar con su función `set…`, hace que React vuelva a pintar el componente.
- **Efecto** (`useEffect`): código que se ejecuta *después* de pintar (descargar datos, guardar en `localStorage`…). La lista final `[x]` dice "repítelo cuando cambie `x`"; `[]` significa "solo una vez".
- **Contexto** (`createContext` + `<X.Provider value={…}>` + `useContext`): una forma de pasar un valor a todos los componentes de dentro sin ir pasándolo de mano en mano. Aquí hay tres: datos del juego, partida guardada e idioma.
- **Hook**: función que empieza por `use…` (`useState`, `useSave`, `useI18n`…). Solo se llama dentro de componentes.

## 3. Mapa de carpetas

```
data/curated/*.yaml     Datos escritos a mano (bosses, zonas…)        ← los editas tú o el editor visual
data/generated/*.json   Armas, escudos, hechizos, cenizas y datos del mapa (scripts de importación)
data/i18n/*.json        Textos de la interfaz en ca / es / en
data/schemas/           JSON Schema generados (autocompletado en VS Code)
scripts/                Programas que se ejecutan en tu ordenador (no en la web)
src/model/              Esquemas Zod: la "ley" de cómo son los datos
src/data/load.ts        Descarga los datos en el navegador
src/state/              Contextos de React (datos del juego, partida)
src/storage/            Guardar / cargar / migrar la partida
src/engine/             Motor de progreso: qué está hecho, disponible, bloqueado o perdido
src/builds/             Cálculos de builds y enlace para compartir
src/map/                Puntos, filtros e instrucciones del mapa, y piezas de Leaflet
src/i18n/               Traducciones
src/components/, pages/ Interfaz
public/                 Se copia tal cual a la web (public/data se genera; public/admin es el editor)
tests/                  Tests
```

## 4. Flujo A — De los YAML a la web: `npm run dev`

`package.json:12` define `"dev": "npm run data:build && vite"`: primero prepara los datos y, si salen bien, arranca Vite.

1. **`npm run data:build`** ejecuta `scripts/build-data.ts` en tu ordenador.
2. `build-data.ts:13` llama a `loadCurated()` (`scripts/lib/data.ts:60`), que lee cada `data/curated/<nombre>.yaml`, lo convierte de YAML a objetos y lo pasa por `loadList` (`data.ts:40`). Allí `safeParse` (`data.ts:51`) valida cada registro con su esquema de `src/model`. Si algo no encaja, se guarda un error con el id del registro y el campo.
3. `build-data.ts:14` hace lo mismo con `data/generated` (hoy vacío).
4. `build-data.ts:18` llama a `checkIntegrity` (`src/model/integrity.ts`): ids repetidos, referencias a ids que no existen, ciclos… Si hay errores, `build-data.ts:20-23` los imprime y **para** (`process.exit(1)`); Vite no llega a arrancar.
5. `build-data.ts:26-42` monta las colecciones finales: une los objetos generados con sus extras y junta todos los nodos de progresión en `nodes`.
6. `build-data.ts:46` borra `public/data/`, y en el bucle siguiente escribe un JSON por colección con un **hash** del contenido en el nombre (`nodes.3fa2c91b0e.json`). Si el contenido cambia, cambia el nombre, y el navegador no usa una copia vieja de su caché.
7. `build-data.ts:58-59` escribe `public/data/manifest.json`: la versión de datos y qué fichero corresponde a cada colección.
8. **`vite`** arranca el servidor en `http://localhost:5173`. Por la opción `base: "/elden-tool/"` de `vite.config.ts` (la misma ruta que en GitHub Pages), la web está en **`http://localhost:5173/elden-tool/`**.

## 5. Flujo B — Abrir la web en el navegador

1. El navegador pide `index.html`: un `<div id="root">` vacío y un `<script src="/src/main.tsx">`.
2. `src/main.tsx:6` — `createRoot(document.getElementById("root")!).render(<App />)`: React toma el control de ese `div` y pinta el componente `App`.
3. `src/App.tsx:49` — `App` empieza con el estado `{ status: "loading" }`, y `App.tsx:60-66` pinta "Carregant dades…".
4. `App.tsx:51-58` — un efecto (solo una vez, por el `[]`) llama a `loadGameData()`.
5. `src/data/load.ts:40` — `loadGameData` descarga `manifest.json` (`load.ts:41`). La dirección sale de `load.ts:31`: `BASE_URL` (`/elden-tool/`) + `data/`.
6. `load.ts:43-51` — con el manifiesto descarga **a la vez** (`Promise.all`) las siete colecciones, y **valida cada una con Zod** (`fetchJson`, `load.ts:33`). Si el servidor devolviera algo con otra forma, fallaría aquí en vez de romper la interfaz más tarde.
7. `load.ts:52` devuelve todo junto. De vuelta en `App.tsx:53`, el estado pasa a `{ status: "ready", data }` y React vuelve a pintar `App`.
8. Ahora `App` pinta tres "envoltorios" de contexto, uno dentro de otro:
   - `GameDataContext.Provider` (`App.tsx:69`): pone los datos del juego al alcance de toda la app (`useGameData()`).
   - `SaveProvider` (`App.tsx:70`, código en `src/state/SaveContext.tsx:21`): carga la partida. `initialSave` (`SaveContext.tsx:16-19`) lee `localStorage` con `loadFromStorage` (`src/storage/save.ts:53`) y la valida con `parseSave` (`save.ts:26`). Si no hay partida o no es válida, crea una vacía con `createEmptySave` (`save.ts:6`), con el idioma por defecto (catalán).
   - `LocalizedApp` (`App.tsx:77`) → `I18nProvider` (`App.tsx:80`, código en `src/i18n/index.tsx:16`) con el idioma de la partida. Además pone `<html lang="ca">` (`index.tsx:18`) para lectores de pantalla y buscadores.
9. `HashRouter` + `Routes` (`App.tsx:83-102`) deciden qué página pintar según lo que hay detrás de `#` en la dirección: `#/settings` → `SettingsPage`; sin nada → `HomePage`. Se usa `#` porque GitHub Pages no sabe redirigir rutas de una aplicación de una sola página.
10. Todas las rutas están dentro de `<Route element={<Layout />}>` (`App.tsx:85`); las de las secciones salen de la lista `SECTIONS` de `src/sections.ts` (`App.tsx:87`), la misma que usan el menú y las tarjetas de la portada. `src/components/Layout.tsx:15` pinta cabecera, menú (`NAV`, `Layout.tsx:9`, con `NavLink`, que marca la página activa) y pie, y en medio `<Outlet />` (`Layout.tsx:83`), que es "aquí va la página de la ruta actual".
11. `src/pages/HomePage.tsx:7` usa `useGameData()` y pinta "Dades carregades: 5 nodes de progrés, 0 objectes" (`HomePage.tsx:19`) con `t("home.summary", { nodes, items })`.
12. **Traducción**: `t` viene de `useI18n()` → `index.tsx:23` → `translate()` (`src/i18n/translate.ts:11`). Busca la clave en el idioma actual, si falta en catalán (`translate.ts:16`), y sustituye `{nodes}` por el número (`translate.ts:17`).

## 6. Flujo C — Cambiar el idioma (y el guardado automático)

1. En `#/settings`, el `<select>` de idioma (`src/pages/SettingsPage.tsx:69`) tiene un `onChange` (`SettingsPage.tsx:71-72`) que llama a `update(...)` con una función: "copia la partida cambiando `settings.language`".
2. `update` está en `SaveContext.tsx:39-40`: llama a `setSave` con esa copia y actualiza `updatedAt`. **No se modifica la partida: se sustituye por una nueva.**
3. Como el estado `save` ha cambiado, React vuelve a pintar todo lo que depende de él: `LocalizedApp` pasa el nuevo idioma a `I18nProvider`, y todos los `t(...)` devuelven ya los textos en el idioma elegido.
4. El efecto de `SaveContext.tsx:27-34` se dispara porque cambió `save`. La primera vez no hace nada (`first`, para no guardar nada más cargar). Las demás programa un guardado a los 400 ms (`setTimeout`). Si hay otro cambio antes, el `return () => clearTimeout(timer)` cancela el anterior (*debounce*: un solo guardado tras una ráfaga de cambios).
5. `saveToStorage` (`save.ts:63`) escribe la partida en `localStorage` dentro de un `try/catch`. Si el navegador no deja guardar (modo privado, cuota llena), devuelve `false` y la página de ajustes muestra un aviso para exportar.

## 7. Flujo D — Exportar e importar la partida

- **Exportar**: `exportSave` (`SettingsPage.tsx:27`) convierte la partida a JSON, crea un enlace temporal y simula un clic para descargar `elden-tool-AAAA-MM-DD.json` (`exportFileName`, `save.ts:72`).
- **Importar**: el `<input type="file">` (`SettingsPage.tsx:100-105`) llama a `importSave` (`SettingsPage.tsx:37`):
  1. Lee el fichero y lo interpreta como JSON (`SettingsPage.tsx:43`). Si no es JSON, muestra un error.
  2. `parseSave(raw, knownIds)` (`save.ts:26`) primero aplica las **migraciones** (`src/storage/migrations.ts:13`: si el fichero es de una versión antigua del formato, lo va convirtiendo versión a versión, `migrations.ts:17-20`) y después valida con Zod.
  3. Descarta los ids que ya no existen en los datos (`save.ts:33-36`), por ejemplo un boss renombrado, y devuelve cuántos ha descartado.
  4. `replace(result.save)` (`SettingsPage.tsx:53`) sustituye la partida; el guardado automático del flujo C la escribe en `localStorage`.

## 8. Flujo E — Comprobaciones, CI y despliegue

- **`npm run check`** (`package.json:25`) ejecuta en orden:
  1. `lint`: ESLint (errores típicos) y Prettier (formato).
  2. `typecheck`: `tsc -b` comprueba los tipos de todo el proyecto sin generar nada.
  3. `data:validate`: `scripts/validate-data.ts`, los mismos pasos 2–4 del flujo A, pero mostrando *todos* los errores.
  4. `test`: Vitest ejecuta `tests/*.test.ts`.
- **CI** (`.github/workflows/ci.yml`): en cada pull request y cada push a `main`, GitHub ejecuta lo mismo en una máquina limpia, y además comprueba que `data/schemas` y `public/admin/config.yml` están regenerados, y que `npm run build` funciona.
- **Despliegue** (`.github/workflows/deploy.yml`): en cada push a `main` ejecuta `npm ci` y `npm run build` (`package.json:13`: datos, tipos y `vite build`, que deja la web en `dist/`), y publica `dist/` en GitHub Pages.

## 9. Lo nuevo de diciembre: condiciones y editor visual

Explicado en detalle en la respuesta del 5 de diciembre y en `DOCUMENTATION.md` §3.1 y §13. En resumen:

- Una condición es `{ mode: all|any, conditions: [...] }` y cada elemento tiene un `type` (boss, npc, zone…) que decide sus campos (`src/model/condition.ts`).
- `integrity.ts` comprueba que cada id existe y es del tipo que dice la comprobación.
- El editor `/admin/` (Sveltia CMS) lee `public/admin/config.yml`, generado por `scripts/build-cms-config.ts` a partir de las constantes del modelo; cada cambio se guarda como pull request.

## 10. Dónde ver cada cosa con `npm run dev`

| Qué | Dirección |
| --- | --- |
| La web | http://localhost:5173/elden-tool/ |
| Ajustes (idioma, exportar/importar) | http://localhost:5173/elden-tool/#/settings |
| Editor visual (en Chrome o Edge: *Work with Local Repository* → carpeta `elden-tool`) | http://localhost:5173/elden-tool/admin/index.html (en local hace falta el `index.html` final) |
| Los datos ya compilados | http://localhost:5173/elden-tool/data/manifest.json |

`http://localhost:5173/` a secas no muestra la web: falta `/elden-tool/`.

## 11. Flujo F — Filtrar las armas

1. El usuario elige «INT» en el desplegable de escalado: `onChange` llama a `set("stat", "int")` (`set` se pasa a los filtros en `src/pages/WeaponsPage.tsx:79` y está definida en `:42`).
2. `set` construye los filtros nuevos y `filtersToParams` (`src/catalog/filter.ts:97`) los convierte en `?stat=int`, solo con lo que no es el valor por defecto. `setParams(…, { replace: true })` cambia la URL sin llenar el historial.
3. Al cambiar la URL, React vuelve a pintar `WeaponsPage`: `parseFilters` (`filter.ts:78`) lee la URL (`WeaponsPage.tsx:34`) y descarta cualquier valor desconocido.
4. `applyFilters` (`filter.ts:163`, llamado en `WeaponsPage.tsx:35` dentro de `useMemo`) pasa cada objeto por `matchesFilters` (`filter.ts:144`). El escalado lo comprueba `matchesScaling` (`:138`) con `gradeAtLeast` (`:123`). La búsqueda de texto (`:147`) mira el nombre en el idioma actual, el inglés y el id, sin acentos ni mayúsculas.
5. La tabla se vuelve a pintar con los resultados. Cada nombre es un `Link` a `/weapons/<id>` que guarda los filtros en `state` (`WeaponsPage.tsx:181`).
6. `WeaponPage` (`src/pages/WeaponPage.tsx:22`) lee el `:id` con `useParams` (`:25`) y monta el enlace de vuelta con esos filtros (`:29`). Si el arma tiene `boosts`, los muestra en «Efectes» (`:108`) traduciendo cada valor con `labelKey("boost", …)`.

## 12. Flujo G — El mapa y «Dónde está»

Los datos salen de `npm run data:locations` y `npm run data:tiles`. `scripts/build-data.ts:57` los junta en `public/data/map.<hash>.json`, aparte del resto para que solo se descarguen cuando hacen falta. El mapa lo dibuja **Leaflet**, una librería que trabaja por su cuenta, fuera de React: un `useRef` guarda el `<div>` donde pinta y varios `useEffect` le pasan los cambios.

1. `src/App.tsx:27`: `lazy()` descarga el código del mapa solo al entrar en `#/map`.
2. `src/pages/MapPage.tsx:33`: `useMapData()` llama a `loadMapData` (`src/data/loadMap.ts:17`), que descarga el fichero una sola vez.
3. `MapPage.tsx:58` lee los filtros de la URL; `:64` crea los puntos con `buildPins` (`src/map/pins.ts:76`) y `:70` se queda con los visibles.
4. `src/components/map/GameMap.tsx:34` crea el mapa; `:55` pone la imagen de fondo y `:80` dibuja los puntos.
5. Al pulsar un punto (`GameMap.tsx:88`), `select` (`MapPage.tsx:86`) escribe `pin=…` en la URL; `GameMap.tsx:104` pone el anillo y centra el mapa.
6. En la ficha de un arma (`src/pages/WeaponPage.tsx:125`) o hechizo (`SpellPage.tsx:66`), `ItemPlaces` busca el sitio, `describePlace` (`src/map/directions.ts:23`) escribe los pasos y `PlaceSnippet` pinta el fragmento de mapa.

## 13. Flujo H — Marcar el progreso

La partida solo guarda lo que marcas tú. Todo lo demás se calcula cada vez.

1. En `#/progress`, el `onChange` de una casilla (`src/components/progress/NodeRow.tsx:32`) llama a `requestToggle` (`src/state/MarkContext.tsx:25`). Si no hay nada que preguntar (flujo J), este llama a `toggle` (`src/hooks/useProgress.ts:24`), que cambia la lista `completed` de la partida.
2. `useProgress.ts:15` vuelve a ejecutar `computeProgress` (`src/engine/index.ts:156`). `useMemo` significa «recalcula solo si cambian estos datos».
3. `closeImplications` (`engine/index.ts:47`) deduce en cadena: la Gran Runa de Godrick implica a Godrick, este el castillo, el castillo a Margit y Margit a Colina Tormentosa.
4. Cada nodo queda como hecho, disponible, bloqueado o perdido, con el motivo. Bosses y Mapa usan el mismo cálculo, así que coinciden.
5. Con el modo sin spoilers, `hiddenIds` (`src/progress/spoilers.ts:9`, que usa `isSpoiler`, `engine/index.ts:228`) decide qué nombres salen como «???» (flujo K).

## 14. Flujo I — Builds y enlace para compartir

1. En `#/builds`, añadir o quitar un objeto llama a `change` (`src/pages/BuildsPage.tsx:51`), que guarda la build en la partida.
2. `BuildsPage.tsx:255-256`: `minimumStats` (`src/builds/index.ts:53`) toma el mayor requisito de cada atributo y `rankClasses` (`:84`) calcula con qué clase se llega con menos nivel. Ejemplo: si la build pide INT 38 y el Astrólogo empieza en INT 16 a nivel 6, hay que subir 22 puntos.
3. «Compartir» (`BuildsPage.tsx:65-66`) mete la build en la URL con `encodeBuild` (`builds/index.ts:125`): JSON escrito en base64url, un alfabeto que cabe en un enlace.
4. Al abrir el enlace, `BuildsPage.tsx:49` la lee con `decodeBuild` (`builds/index.ts:140`) y la enseña sin tocar la tuya hasta que pulses «Quedármela» (`:91`).

El formato de la partida pasó a la versión 2. Una **migración** (`src/storage/migrations.ts:11`) convierte las partidas antiguas al cargarlas; sin ella se rechazarían por no tener los campos nuevos.

## 15. Flujo J — El aviso de requisitos

El cálculo está en una función pura (`planMark`): recibe datos y devuelve un resultado sin tocar nada. El aviso solo pinta ese resultado. Así se puede probar con tests y da lo mismo desde Progreso, Bosses o Mapa.

Ejemplo: marcar «Llegar a la Fortaleza de la Mesa Redonda».

1. La casilla (`src/components/progress/NodeRow.tsx:32`) llama a `requestToggle(id, true)` (`src/state/MarkContext.tsx:25`). Como la partida no ha cambiado, la casilla sigue sin marcar.
2. `MarkContext.tsx:26` llama a `planMark` (`src/engine/mark.ts:36`). La mesa pide «basta con uno» (Margit, Liurnia Sur o Caelid Sur) y ninguno está hecho: sale un `choice` con tres opciones y `needsConfirm` es verdadero. Se guarda como pendiente con `setPending`.
3. `RequirementsDialog` recibe el plan y abre el `<dialog>` (`src/components/progress/RequirementsDialog.tsx:22`).
4. Si eliges Margit, `onChoose` (`RequirementsDialog.tsx:73`) guarda la opción y `MarkContext.tsx:23` recalcula el plan: ahora `mark` lleva la mesa y Margit, y `added` su zona.
5. Aceptar llama a `accept` (`MarkContext.tsx:30`), que añade `plan.mark` a `completed` (`:32`). Lo demás se deduce con `closeImplications` (`src/engine/index.ts:47`, que usa `requiredIds`, `src/model/condition.ts:180`).
6. A los 400 ms la partida se guarda (`src/state/SaveContext.tsx:32` → `saveToStorage`, `src/storage/save.ts:64`).

Cancelar o pulsar Escape solo borra lo pendiente: la partida no cambia.

## 16. Flujo K — Sin spoilers

Todas las pantallas preguntan lo mismo a un único sitio, así que ocultan lo mismo.

1. `SpoilerProvider` (`src/state/SpoilerContext.tsx:17`) llama a `hiddenIds` (`src/progress/spoilers.ts:9`): con el modo activado, junta los nodos bloqueados de un nivel superior al alcanzado (`isSpoiler`, `src/engine/index.ts:228`) los NPC de nivel superior sin ningún paso hecho, con sus pasos, y los finales; y quita lo revelado.
2. Progreso, Bosses, Mapa, `ConditionView` y el aviso usan `useSpoilers()` (`src/hooks/useSpoilers.ts`): `isHidden`, `nameOf` (devuelve «???» para lo oculto) y `reveal`.
3. Los datos del mapa traen nombres sin nivel de spoiler (quién da un objeto, marcadores de boss): `hiddenByName` (`src/progress/spoilers.ts:43`) los relaciona por el nombre en inglés.
4. «Mostra» llama a `reveal` (`SpoilerContext.tsx:29`). Lo revelado se queda en memoria: no se guarda en la partida y se olvida al recargar.

## 17. Flujo L — Ruta y «Se pierden»

Las dos pantallas no guardan nada: calculan a partir de la partida cada vez que cambia.

1. `RoutePage` llama a `suggestRoute` (`src/progress/route.ts:36`) con los nodos, el progreso y tu nivel. Devuelve las zonas abiertas con algo pendiente, ordenadas, y las 5 próximas bloqueadas. La página (`src/pages/RoutePage.tsx:102`) destaca la primera y pliega las demás.
2. `MissablesPage` llama a `findMissables` (`src/pages/MissablesPage.tsx:15`, definida en `src/progress/missables.ts:69`): separa lo que tiene `lostIf` o depende de un NPC con `failsIf` en «en riesgo», «más adelante» y «ya perdido», agrupado por lo que lo provoca.
3. Al marcar algo desde cualquier pantalla, `planMark` (`src/engine/mark.ts:98`) compara el antes y el después: lo que pasaría a perdido va en `loses`, y el aviso pide confirmación (`mark.ts:103`).
4. En la portada, `HomeSummary` (`src/components/HomeSummary.tsx:14`) resume lo mismo, solo si has marcado algo.

## 18. Flujo M — Finales

1. `EndingsPage` llama a `endingStatuses` (`src/pages/EndingsPage.tsx:30`, definida en `src/progress/endings.ts:18`): para cada final dice si es posible, está bloqueado o hecho, y qué pasos faltan.
2. Elegir una tarjeta guarda `targetEnding` en la partida y revela su nombre.
3. Para el elegido, `endingRisks` (`src/progress/endings.ts:57`) junta las reglas `avoid` que ya se pueden incumplir y lo que puede hacer perder un paso pendiente.
4. Al marcar algo, `planMark` recibe el final elegido: si aceptar lo bloquea (`src/engine/endings.ts`), el aviso lo dice.
5. `npm run data:validate` juega los datos (`checkReachability`, `src/engine/reachability.ts:94`): desde una partida vacía se llega a todo y los seis finales se completan.

## 19. Flujo N — Cenizas de guerra

1. `npm run data:import`: `convertAshes` (`scripts/lib/ashes.ts`) lee las tablas del juego y escribe `data/generated/ashes-of-war.json`; `addTakesAsh` marca las armas que admiten cenizas.
2. `#/ashes` → `AshesPage` (`src/pages/AshesPage.tsx`): lee los filtros de la URL y llama a `filterAshes` (`src/catalog/ashes.ts`).
3. `#/ashes/<id>` → `AshPage`: datos, «Dónde está» (`ItemPlaces`) y los tipos de arma.
4. En la ficha de un arma, el enlace «Cendres de guerra compatibles» abre la lista ya filtrada por su tipo.
5. En Builds, cada arma compatible tiene un desplegable. `setAsh` (`src/pages/BuildsPage.tsx`) guarda la ceniza y propone su afinidad.

## 19. Flujo N — Semillas y lágrimas

1. `npm run data:locations`: `convertCollectibles` (`scripts/lib/collectibles.ts`) busca los lotes que dan una semilla o una lágrima, les pone posición, gracia y zona, y escribe `data/generated/collectibles.json`.
2. `npm run data:build`: `loadProgress` (`scripts/lib/data.ts`) los junta con los nodos escritos a mano; a partir de aquí son nodos como los demás (Progreso, Ruta, guardado).
3. `#/map`: `buildPins` (`src/map/pins.ts`) crea los puntos de la capa «Millores»; la tarjeta permite marcarlos como recogidos.

## 20. Flujo O — Tests en el navegador

Los tests de `tests/` prueban funciones sueltas; los de `e2e/` abren la web en un Chromium de verdad y la usan como una persona.

1. `npm run test:e2e` (`package.json`) hace dos builds: el normal (`dist`) y uno sin imágenes del juego (`dist-no-images`).
2. `playwright.config.ts` sirve los dos con `vite preview` y ejecuta cada test a 1300 y 390 px.
3. Cada test deja una partida en `localStorage` (`seed`, `e2e/helpers.ts`), busca los controles por su función y su nombre (con los textos de `ca.json`) y comprueba el resultado.
4. Si uno falla, `npx playwright show-trace test-results/…/trace.zip` enseña la grabación paso a paso.
