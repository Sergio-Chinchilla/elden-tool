# TAREA-004 · Bosses, NPC y misiones de Necrolimbo, Colina Tormentosa, Península del Llanto y Velo Tormentoso

Estado: hecha (2026-12-17)
Depende de: ninguna (solo toca `data/curated/`). Se recomienda lanzarla con la opción **Completa** (`/tarea`), porque es sobre todo investigación.

## Objetivo

Los datos de progresión cubren las primeras zonas del juego, las de la región `limgrave` y `weeping-peninsula` de `data/curated/regions.yaml`:

| Zona (`zones.yaml`) | Qué abarca |
| --- | --- |
| `limgrave-west` | Necrolimbo oeste, Cementerio Varado y Capilla de la Anticipación |
| `limgrave-east` | Necrolimbo este y Bosque Brumoso |
| `stormhill` | Colina Tormentosa |
| `weeping-peninsula-overworld` | Península del Llanto, con el Castillo de Morne |
| `stormveil-castle` | Castillo de Velo Tormentoso |

Al terminar, el editor (el amigo del usuario) solo tiene que **revisar**: todos los bosses de esas zonas, los NPC con misión que empiezan o pasan por ellas, sus pasos, los eventos y objetos clave que esos pasos necesitan y un informe con lo que hay que verificar.

## Contexto

- **No es una tarea de código.** Solo se escriben YAML en `data/curated/`. No se toca nada de `src/`, `scripts/` ni `tests/`.
- El modelo de datos está explicado en `DOCUMENTATION.md` §3 (sobre todo §3.1 Condiciones, §3.2 Nodos, §3.3 NPC) y, en lenguaje sencillo, en `docs/guia-colaborador.md` §5–§7, con la tabla «Cuál usar en cada situación del juego». Leer ambas antes de empezar.
- Ficheros que se rellenan: `bosses.yaml`, `npcs.yaml`, `quest-steps.yaml`, `events.yaml`, `key-items.yaml`. Ya existen `margit`, `godrick`, `godricks-great-rune` y `roundtable-hold-reached`: **completarlos sin cambiar sus ids**.
- La validación (`npm run data:validate`) comprueba los esquemas, que cada id referenciado exista y sea del tipo correcto, que no haya ciclos en `requires` ni en `implies`, y que cada paso esté en `questSteps` de su NPC y viceversa.
- **Fuentes** (regla de `DOCUMENTATION.md` §7):
  - Referencia principal: [Elden Ring Wiki de wiki.gg](https://eldenring.wiki.gg/) (CC BY-SA 4.0, compatible con nuestros datos).
  - Fextralife solo para contrastar datos. **Nunca** copiar su texto.
  - Todos los textos (`notes`, nombres de pasos) se redactan **con palabras propias**, cortos. Copiar frases de cualquier wiki está prohibido; los nombres propios del juego sí se usan tal cual.
  - No hacer scraping masivo: leer las páginas necesarias una a una.

## Fuera de alcance

- Zonas fuera de la tabla, salvo los pasos de misión que pasan por la Mesa Redonda (`roundtable-hold-reached`), que sí entran.
- Coleccionables (semillas doradas, lágrimas sagradas, mapas): tarea posterior.
- Finales (`endings.yaml`).
- Cambiar zonas o regiones. Excepción: añadir `requires` a una zona si un dato de esta tarea lo hace posible. Por ejemplo, si Velo Tormentoso requiere a Margit, eso ya está.
- Tocar código, esquemas o tests.

## Reglas para escribir cada registro

### Ids y nombres

- Id: nombre en **inglés** en kebab-case, sin apóstrofos ni acentos (`Flying Dragon Agheel` → `flying-dragon-agheel`).
- Si el nombre se repite (Night's Cavalry, Deathbird, Erdtree Burial Watchdog…), añadir la zona o la mazmorra: `nights-cavalry-limgrave`, `erdtree-burial-watchdog-stormfoot`.
- `name.es` es el nombre de la traducción oficial española del juego. Si no se puede confirmar, poner el mejor candidato y añadir al final de `notes.es` el texto `VERIFICAR nombre ES.`
- No poner `ca`: la web usa el español mientras falte.

### Bosses (`bosses.yaml`)

- `zone`: una de las cinco zonas de la tabla. Si el boss está dentro de una mazmorra (catacumbas, cuevas, túneles, prisiones eternas), la zona es la de superficie donde está la entrada, y la mazmorra se nombra en `notes` («En las Stormfoot Catacombs.», con el nombre oficial en español si se conoce).
- `region`: la región de esa zona.
- `mandatory`: `true` solo si wiki.gg lo indica como obligatorio para terminar el juego. Si hay duda, `false` y `VERIFICAR obligatorio.` en las notas.
- `remembrance`: `true` solo si suelta un Recuerdo. En estas zonas solo debería ser Godrick; en ese caso, también `tags: [remembrance]`.
- `recommendedLevel`: el rango de su zona, salvo que wiki.gg dé otro.
- `requires`: solo condiciones de acceso **seguras**. Por ejemplo, un boss que solo aparece de noche no necesita condición (no existe una comprobación de hora); se indica en las notas («Solo de noche.»). Un boss dentro de Velo Tormentoso no necesita repetir el requisito de la zona.
- `notes`: dónde está y cualquier dato práctico, en una o dos frases propias, en `es` y `en`.
- `wikiUrl`: la página del boss en eldenring.wiki.gg.
- `spoilerTier`: 0 en Necrolimbo y la Península; 1 en Colina Tormentosa y Velo Tormentoso.

Lista de partida (nombres en inglés, como en wiki.gg) para comprobar y completar. No es exhaustiva y puede tener errores; manda wiki.gg:

- `limgrave-west` / `limgrave-east`:
  - Grafted Scion (tutorial), Soldier of Godrick, Tree Sentinel, Flying Dragon Agheel, Tibia Mariner, Night's Cavalry y Mad Pumpkin Head;
  - Bloodhound Knight Darriwil (Forlorn Hound Evergaol), Ulcerated Tree Spirit (Fringefolk Hero's Grave) y Grave Warden Duelist;
  - los de las cuevas: Patches, Demi-Human Chiefs, Beastman of Farum Azula y Guardian Golem;
  - Stonedigger Troll, en Limgrave Tunnels.
- `stormhill`: Margit (ya existe), Crucible Knight (Stormhill Evergaol), Deathbird y Bell Bearing Hunter (de noche), Erdtree Burial Watchdog (Stormfoot Catacombs) y Black Knife Assassin (Deathtouched Catacombs).
- `weeping-peninsula-overworld`: Leonine Misbegotten (Castle Morne), Erdtree Avatar, Ancient Hero of Zamor (Weeping Evergaol), Cemetery Shade, Erdtree Burial Watchdog (Impaler's Catacombs), Miranda the Blighted Bloom, Runebear, Scaly Misbegotten, Night's Cavalry y Deathbird.
- `stormveil-castle`: Godrick (ya existe) y los bosses o minibosses del castillo que wiki.gg cuente como boss, por ejemplo Ulcerated Tree Spirit o Grafted Scion. No incluir enemigos normales.

### NPC y pasos de misión (`npcs.yaml`, `quest-steps.yaml`)

- Incluir **todos** los NPC con misión que empiezan o tienen algún paso en estas zonas. Lista de partida, también a comprobar:
  - Necrolimbo y Colina Tormentosa: White Mask Varré, Kenneth Haight, Boc the Seamster, Sorceress Sellen, Roderika, Alexander (Iron Fist), Patches, Blaidd, Yura y D, Hunter of the Dead;
  - Península del Llanto: Irina y Edgar;
  - Velo Tormentoso: Gostoc, Nepheli Loux y Rogier.
- Para cada NPC se escriben solo **los pasos que ocurren en estas zonas o en la Mesa Redonda**. Se escriben en orden y `questSteps` del NPC los lista en ese mismo orden.
  - Si la misión sigue en otras regiones, añadir en las `notes` del **último paso escrito**: «La misión continúa en <región>; pendiente de añadir.» (y en inglés).
  - Los pasos que faltan se añadirán región a región en tareas posteriores.
- Cada paso:
  - `id` = `<npc>-<verbo-corto>`: `varre-meet-first-step`, `irina-give-letter-to-edgar`;
  - `npc`, `zone` (donde ocurre), `region`;
  - `requires`, con el paso anterior (`type: quest-step`, `state: done`) y lo que haga falta (bosses, objetos, eventos);
  - `lostIf` si hay un punto de no retorno conocido (el NPC muere, se vuelve hostil, otro evento lo impide);
  - `notes`: qué hacer, en una frase;
  - `spoilerTier` según lo que revela;
  - `wikiUrl`: la página de la misión del NPC en wiki.gg.
- `failsIf` del NPC: cuándo falla la misión entera dentro de estas zonas (normalmente `type: npc`, `state: dead`, o el paso de otro NPC). Si en wiki.gg no está claro, no ponerlo y anotarlo en el informe.
- Estado `hostile` de un NPC: usarlo cuando atacarlo lo vuelve hostil sin matarlo (reversible con el Rocío Celestial).

### Eventos y objetos clave (`events.yaml`, `key-items.yaml`)

- Crear solo los que necesiten las condiciones de esta tarea. Por ejemplo:
  - eventos: «aceptar la oferta de Melina (obtener a Torrent)» o «entrar en la Mesa Redonda»;
  - objetos clave: Silbato del Corcel Espectral, Campana de Invocación de Espíritus, Medallones…
- Completar `roundtable-hold-reached` con su `requires` correcto, según wiki.gg.

### Condiciones: qué hacer si un dato no es seguro

- **Nunca inventar** una condición. Si wiki.gg no la confirma, o dos fuentes se contradicen:
  1. no poner la condición;
  2. añadir `VERIFICAR: <qué y por qué>` al final de `notes.es`;
  3. listarla en el informe (abajo).
- Un `requires` con una sola comprobación positiva ya se da por hecho al marcar el nodo; no repetirlo en `implies`. Ese error ya provocó un ciclo en la fase 0.
- Mantener las condiciones simples: `mode: all` con pocas comprobaciones. Usar subgrupos solo si de verdad hay un «o».

## Pasos

1. Leer `DOCUMENTATION.md` §3, `docs/guia-colaborador.md` §5–§7 y los YAML actuales de `data/curated/`.
2. Para cada zona de la tabla, consultar en wiki.gg la página de la zona y sus listas de bosses y NPC, y montar la lista definitiva, partiendo de las listas de arriba.
3. Escribir `bosses.yaml` (completar `margit` y `godrick`; añadir el resto). Ejecutar `npm run data:validate`.
4. Escribir los eventos y objetos clave necesarios. Validar.
5. Escribir los NPC y sus pasos, un NPC cada vez, y validar después de cada uno.
6. Escribir `tareas/TAREA-004-informe.md` con:
   - un resumen con cuántos bosses, NPC, pasos, eventos y objetos clave se han añadido;
   - una tabla de **todo lo marcado VERIFICAR**: fichero, id, qué hay que comprobar y fuente consultada;
   - los NPC cuya misión sigue en otras regiones;
   - las páginas de wiki.gg consultadas, una por línea.
7. Ejecutar `npm run check` y `npm run build`.

## Tests

No se añaden tests: `tests/data.test.ts` ya valida todos los datos reales con los esquemas y la integridad.

## Criterios de aceptación

- [ ] Todos los bosses de las cinco zonas que wiki.gg lista como boss están en `bosses.yaml`, con zona, región, nivel, notas y enlace.
- [ ] Cada NPC con misión que pasa por estas zonas está en `npcs.yaml`, con sus pasos de estas zonas en `quest-steps.yaml`, en orden.
- [ ] Ningún texto copiado de una wiki; ningún dato sin fuente sin su `VERIFICAR`.
- [ ] `tareas/TAREA-004-informe.md` existe y lista todos los `VERIFICAR`.
- [ ] `npm run data:validate`, `npm run check` y `npm run build` en verde.
- [ ] Solo cambian ficheros de `data/curated/` y el informe.

## Explicación esperada

- Resumen de lo añadido y de las decisiones de modelado menos obvias. Por ejemplo, cómo se ha representado una misión que se rompe si muere otro NPC.
- Dos ejemplos trazados de principio a fin: un boss (`bosses.yaml` → validación → `public/data/nodes.*.json`) y una misión (paso 1 → paso 2 con su `requires` → `failsIf` del NPC), explicando qué comprueba la validación en cada punto.
- Qué debe revisar primero el editor (lo marcado `VERIFICAR`, en el informe).
