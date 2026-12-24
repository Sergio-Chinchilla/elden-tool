# TAREA-023 · Filtros de Bosses

Estado: hecha (2026-12-24)
Depende de: TAREA-018

## Objetivo

Filtrar los bosses por región, nivel recomendado y estado (accesible, bloqueado, perdido).

## Pasos

1. `src/progress/bosses.ts` — `BossFilters` gana `region: string` («» = todas), `min`/`max` (nivel; `undefined` = sin límite) y `status: "all" | "available" | "locked" | "lost" | "completed"`. Un boss pasa el filtro de nivel si su rango **se cruza** con el pedido. `status` sustituye a `hideDefeated`; una URL antigua con `hideDefeated=1` se lee como `status` «pendientes», que se añade como valor `pending` (todo menos lo completado).
2. `src/pages/BossesPage.tsx` — un `<select>` de región (solo las que tienen bosses), dos campos numéricos de nivel, un botón «El meu nivell» (del nivel de la partida −10 a +10) y chips de estado. En pantallas estrechas van en el `<dialog>` de filtros, como en Armes: extraer ese diálogo a `src/components/FilterDialog.tsx` y usarlo en las dos páginas, sin cambiar cómo se ve en Armes.
3. Todo en la URL. Botón para quitar los filtros y recuento de resultados con `aria-live="polite"`.
4. Cada boss muestra su estado con las mismas palabras y colores que Progreso, y el motivo si está perdido.
5. Una región oculta por spoilers no se delata en el `<select>`: sale como «???».

## Tests

Cruce de rangos de nivel, cada estado, región, combinación y lectura de la URL antigua.

## Criterios de aceptación

- [x] Los controles quedan alineados y miden 44 px como mínimo; sin desbordes a 320 px.
- [x] `npm run check` y `npm run build` en verde.
