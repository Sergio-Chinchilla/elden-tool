# TAREA-020 · Guía de finales

Estado: hecha (2026-12-24)
Depende de: TAREA-022, TAREA-017

## Objetivo

Elegir un final y ver qué hay que hacer, qué hay que evitar y si ya está bloqueado.

## Pasos

1. `data/curated/endings.yaml` — los seis finales del juego base, con `steps`, `avoid` y `blockedIf`.
2. `src/progress/endings.ts` (puro) — para un final: estado (`open`, `blocked`, `done`), pasos hechos y pendientes, los próximos (los que están `available`), los riesgos (un `avoid` cuya condición se puede cumplir ya y cuyo `before` sigue pendiente, más los `lostIf` de sus pasos pendientes), y el motivo del bloqueo.
3. `src/pages/EndingsPage.tsx` — elegir final con tarjetas de opción; se guarda en `targetEnding` de la partida. Debajo: próximos pasos con casilla (`requestToggle`), riesgos, el resto de pasos plegado y, si está bloqueado, qué lo bloqueó. Con el modo sin spoilers, los finales salen como «???» con botón para revelar; elegir uno lo revela.
4. Portada: si hay final elegido, su próximo paso.
5. Validación (`src/model/integrity.ts` o `scripts/validate-data.ts`): todo nodo es alcanzable desde una partida vacía, y todo final se puede completar siguiendo sus pasos sin quedar bloqueado (DOCUMENTATION §4.6). Un coleccionable o paso marcado como perdido durante la simulación es un error solo si pertenece al final simulado.
6. Textos, `docs/` y `README.md`.

## Criterios de aceptación

- [x] Los seis finales superan la simulación.
- [x] `npm run check` y `npm run build` en verde.
