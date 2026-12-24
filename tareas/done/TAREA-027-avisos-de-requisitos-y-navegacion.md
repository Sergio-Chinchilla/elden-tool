# TAREA-027 · Avisos de requisitos, secciones plegables y menú quieto

Estado: hecha (2026-12-24)
Depende de: TAREA-014, TAREA-025

## Objetivo

- El menú superior no se mueve al cambiar de sección.
- En Encanteris, el buscador queda a la altura de los botones de categoría.
- En Progreso, cada región o NPC se pliega y se despliega.
- Al marcar algo con requisitos sin cumplir, un aviso pregunta antes de marcar los demás.

## Fuera de alcance

Los datos de `data/curated`, el formato de la partida guardada y plegar otras páginas.

## Pasos

### A. Menú quieto (`src/styles.css`, `src/components/Layout.tsx`)

1. Un solo ancho para toda la web: `.content` pasa a `max-width: 82rem` y `.header > *` a `80rem`. Se borran las dos reglas `:has(.catalog-page, .map-page)` que lo ensanchaban solo en algunas páginas (medido: el menú saltaba 138 px). Los textos corridos conservan un máximo de unos 70ch (`.page-lead`, `.boss-notes`, `.node-why`, notas).
2. `html { scrollbar-gutter: stable; }`, para que la barra de desplazamiento no mueva nada al aparecer.
3. Menú en el móvil: desplazar la lista **solo si el enlace activo no se ve entero** (contando el difuminado del 15 % derecho). Si ya se ve, no se toca.
4. Al entrar en otra ruta con un enlace, la página empieza arriba; con atrás/adelante no se toca (`useNavigationType() !== "POP"`, dependiendo de `pathname`, no de los filtros de la URL).

### B. Encanteris

5. `.catalog-toolbar`: `align-items: flex-end` (la etiqueta «Categoria» va encima de los chips y descentraba el buscador). Revisar que Armes, Bosses, Mapa y Builds quedan también alineados por abajo.

### C. Motor (`src/model/condition.ts`, `src/engine/index.ts`)

6. `simpleRequirement(condition): string | null` pasa a `requiredIds(condition): string[]`: todos los ids que la condición exige **siempre**. Modo `all`: los de sus comprobaciones positivas y los de sus subgrupos (recursivo). Modo `any`: solo si tiene un único elemento. Si no, `[]`. `closeImplications` los da todos por hechos. Cambiar todos los usos.
7. `src/engine/mark.ts` (nuevo, puro): `planMark(id, chosen, nodes, npcs, player)` devuelve lo que pasaría al marcar un nodo:
   - `added: string[]` — nodos que quedarían completados y ahora no lo están, sin contar `id` ni lo elegido.
   - `choices: { key: string; node: string; options: { key: string; ids: string[] }[] }[]` — cada grupo `any` sin cumplir de `id` o de cualquier nodo que se vaya a marcar. Una opción es una comprobación positiva (un id) o un subgrupo (sus `requiredIds`). Las comprobaciones que no se pueden marcar (NPC, nivel, cantidad, negativas) no son opciones.
   - `mark: string[]` — ids que hay que guardar: `id` y los de las opciones elegidas.
   - `needsConfirm: boolean` — hay `choices`, o `added` contiene algún `requiredIds` del propio nodo, o algo que no sea una zona. Deducir solo la zona de un boss no pregunta.

   Se calcula por rondas: cierre de lo marcado más `id` → grupos `any` sin cumplir de los nodos nuevos → se añade lo elegido de esos grupos → otra ronda con los nodos nuevos, hasta que no haya más. Un grupo ya preguntado sigue en la lista aunque lo elegido lo cumpla. Lo elegido que ya no corresponde a ninguna opción visible se ignora. Sin bucles infinitos aunque los datos tengan ciclos.

### D. Aviso (`src/state/MarkContext.tsx`, `src/components/progress/RequirementsDialog.tsx`)

8. `MarkProvider`, dentro de los proveedores de datos y partida, ofrece `useMark()` → `requestToggle(id, done)`. Al desmarcar, o si `needsConfirm` es falso, aplica directamente. Si no, abre el aviso y no cambia nada hasta aceptar. Progreso, Bosses y Mapa usan `requestToggle` en lugar de `toggle`.
9. El aviso es un `<dialog>` nativo con `showModal()` (Escape y clic en «Cancel·la» cierran sin cambios; el foco vuelve a la casilla):
   - Título: el nombre de lo que se marca.
   - Un `fieldset` con casillas por cada `choice`: se puede elegir una o varias. Al elegir, el plan se recalcula y la lista de abajo se actualiza (`aria-live="polite"`).
   - La lista de `added`, solo si hay.
   - Botones: «Cancel·la» y aceptar. Aceptar dice «Marca-ho tot» si se marca algo más, y «Marca només aquest» si no se ha elegido nada ni hay añadidos (hay casos reales: se llega a la Mesa Redonda aunque se pierda contra Margit).
   - En modo sin spoilers, los nombres que `isSpoiler` oculta salen como «???».
10. Estilo: caja centrada, `max-width: 32rem`, fondo `--surface`, borde `--border-strong`, filetes `--line-soft` entre bloques y los botones a la derecha; en el móvil, pegada abajo y a todo el ancho. Alto máximo con desplazamiento interior y botones siempre visibles. Aparición corta (opacidad) que se anula con `prefers-reduced-motion`.

### E. Secciones plegables (`src/pages/ProgressPage.tsx`, `src/components/progress/CollapsibleGroup.tsx`)

11. Cada región (y cada NPC en Misiones) es un `<details>` con el `h3` dentro del `summary`, una flecha y el recuento «hechos/total» de ese grupo **sin** aplicar el filtro de estado. Zona pulsable de 44 px como mínimo.
12. El selector de estado del NPC va dentro del cuerpo, no en el `summary` (un control dentro de otro no es accesible). Si el estado no es «Viu», se enseña en el `summary` como texto.
13. Por defecto se abre solo el primer grupo con algo disponible; con un filtro de estado distinto de «Tots» se abren todos. Lo que el usuario abre o cierra se recuerda en `sessionStorage` (siempre en `try/catch`) por pestaña y grupo, y manda sobre lo anterior. Con un filtro activo no se lee ni se escribe ese recuerdo.
14. Encima de los grupos, un botón «Desplega-ho tot» / «Plega-ho tot».

### F. Textos y documentación

15. Claves nuevas en `ca`, `es` y `en`. En catalán: «Si el marques, també es marcarà:», «Per a «{name}» n'hi ha prou amb un d'aquests. Quins has completat?», «Marca-ho tot», «Marca només aquest», «Cancel·la», «Desplega-ho tot», «Plega-ho tot».
16. Actualizar donde se explica la regla del requisito simple (`CLAUDE.md`, `DOCUMENTATION.md`, `docs/`, comentarios): ahora se dan por hechos **todos** los requisitos obligatorios. Añadir a `docs/como-funciona.md` la traza del aviso y corregir las líneas citadas que se muevan.

## Tests

- `requiredIds`: `all` con uno, con varios, con subgrupos `all` y `any`, negativas, NPC y nivel.
- `closeImplications`: un nodo con varios requisitos obligatorios los deduce todos; con `any`, ninguno.
- `planMark`: Mesa Redonda (3 opciones; elegir una, dos o ninguna; elegir una zona o un boss añade lo que arrastra), todos obligatorios, requisitos encadenados, `any` dentro de `all` (`roderika-arrive-roundtable`), solo zona → no pregunta, `any` ya cumplido → no pregunta, ciclo → termina.
- Recuento por grupo sin filtro de estado.

## Criterios de aceptación

- [x] La marca, el primer enlace y el botón de tema no cambian de posición entre las 11 secciones a 1300 y 1920 px.
- [x] Mesa Redonda pregunta; cancelar no cambia nada; aceptar marca lo elegido.
- [x] Funciona igual desde Progreso, Bosses y Mapa, con teclado y a 390 px.
- [x] `npm run check` y `npm run build` en verde.

## Explicación esperada

Por qué el cálculo está en una función pura y el aviso solo la pinta, y la traza de un clic hasta guardar.
