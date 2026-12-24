# TAREA-021 · Semillas Doradas y Lágrimas Sagradas

Estado: hecha (2026-12-24)
Depende de: TAREA-011, TAREA-017

## Objetivo

Las Semillas Doradas y las Lágrimas Sagradas del juego base se pueden marcar en Progreso, salen en la Ruta y se ven en el Mapa.

## Pasos

1. `scripts/lib/collectibles.ts` (nuevo, puro) y `scripts/import-locations.ts` — del mismo origen que los demás objetos: Semilla Dorada = objeto 10010, Lágrima Sagrada = 10020. Salida `data/generated/collectibles.json`: un nodo `collectible` por recogida, con id estable `golden-seed-<lote>` / `sacred-tear-<lote>`, posición, gracia más cercana y etiqueta. Si un lote da varias, una sola casilla con `amount`.
2. Contraste: el juego base tiene 30 lugares o más de semillas y 12 lágrimas. Si el total no cuadra, buscar por qué (duplicados, recompensas de boss, regalo inicial, NPC) y anotarlo; no inventar ni descartar en silencio.
3. Zona: la del dato curado cuya gracia esté más cerca. Para eso, `zones.yaml` gana un campo opcional `graces` **solo si hace falta**; si el cálculo automático no es fiable, asignar la zona a mano en `data/curated/collectibles.yaml` por id.
4. Nombre: «Semilla Dorada · <gracia más cercana>». Las posiciones usan las mismas frases que «Dónde está».
5. Mapa: capa «Millores» (semillas y lágrimas), con casilla para marcar en la tarjeta. Progreso: pestaña Coleccionables, por región. Ruta: pendientes de cada zona.
6. Documentación y tests con tres lugares conocidos de cada tipo.

## Criterios de aceptación

- [x] El recuento está explicado en la documentación.
- [x] `npm run check` y `npm run build` en verde.
