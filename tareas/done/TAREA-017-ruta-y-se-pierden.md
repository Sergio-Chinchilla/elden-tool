# TAREA-017 · Ruta y «Es perden»

Estado: hecha (2026-12-24)
Depende de: TAREA-018, TAREA-023

## Objetivo

- **Ruta**: qué zona toca ahora y por qué, según el nivel y lo desbloqueado.
- **Es perden**: lo que se puede perder, antes de que pase, y lo que ya se ha perdido.
- **Portada**: resumen de la partida con el siguiente paso.

## Pasos

1. `src/progress/route.ts` (puro) — `suggestRoute(nodes, progress, level)`: zonas `available` más las ya alcanzadas con algo pendiente, ordenadas por distancia entre el nivel y `recommendedLevel` (0 si está dentro del rango), después las que tienen bosses obligatorios o coleccionables pendientes y, a igualdad, por nivel mínimo. Cada zona lleva bosses pendientes, coleccionables y objetos clave pendientes y pasos de misión disponibles. Aparte, las próximas bloqueadas (hasta 5, por nivel) con su motivo.
2. `src/pages/RoutePage.tsx` — la primera zona, destacada; las demás, plegables con `CollapsibleGroup`. Cada elemento se marca ahí mismo con `requestToggle`. El nivel del personaje se cambia desde la propia página (reutilizar `PlayerPanel`) y se avisa si está por debajo («Vas 12 nivells per sota») o por encima. Si no hay nada que sugerir, se dice qué falta.
3. `src/progress/missables.ts` (puro) — recorre lo que tiene `lostIf` (nodos) y los pasos de los NPC con `failsIf`. Tres listas: **en riesgo ahora** (el desencadenante ya está disponible y el nodo sigue pendiente), **más adelante** y **ya perdido**. Se agrupa por desencadenante: «Si fas X, perds: …». Un desencadenante es cada comprobación de `lostIf`/`failsIf`; las de grupos `all` se muestran juntas.
4. `src/pages/MissablesPage.tsx` — las tres listas, con «en riesgo» destacado. Lo oculto por spoilers sale como «???».
5. `src/engine/mark.ts` — `planMark` devuelve también `loses: string[]`: nodos pendientes que pasarían a `lost` al aceptar. Si no está vacío, `needsConfirm` es verdadero y el aviso lo enseña en un bloque destacado: «Si ho fas, ja no podràs:».
6. `src/pages/HomePage.tsx` — debajo de la portada (el aro animado **no se toca**), si hay algo marcado: nivel, zona sugerida con enlace a Ruta, bosses derrotados y riesgos actuales. Con la partida vacía, la portada queda como está.
7. Textos, `docs/` y `README.md` (tabla de estado).

## Tests

Orden de la ruta en varios niveles, zona sin nada pendiente, bloqueadas con motivo, clasificación de lo que se pierde y `loses`.

## Criterios de aceptación

- [x] Partida vacía: la ruta empieza por Necrolimbo Oeste.
- [x] Ninguna de las dos secciones dice ya «En construcción».
- [x] `npm run check` y `npm run build` en verde.
