# TAREA-024 · Tests en el navegador

Estado: hecha (2026-12-24)
Depende de: las demás

## Objetivo

Los flujos principales se prueban solos en un navegador real, en local y en la CI.

## Pasos

1. `@playwright/test` como dependencia de desarrollo, `playwright.config.ts` (Chromium, 1300 y 390 px, `vite preview` sobre el build en un puerto propio) y `npm run test:e2e`. No entra en `npm run check`: la CI lo ejecuta en un trabajo aparte, en paralelo, con el navegador en caché.
2. `e2e/`: menú quieto entre secciones, aviso de requisitos (elegir, cancelar, todo obligatorio), marcar y recargar, exportar e importar, filtros en la URL, ficha con «Dónde está», mapa, build compartida, finales, modo sin spoilers, y en cada página ni desbordes ni errores en consola.
3. Una comprobación de que con `GAME_IMAGES_ENABLED = false` no se pide ninguna imagen del juego.
4. `docs/`, `DOCUMENTATION.md` §9 y `CLAUDE.md` (solo si lo aprueba el usuario).

## Criterios de aceptación

- [x] La batería tarda menos de un minuto en local y pasa tres veces seguidas.
- [x] Cada test falla si se rompe lo que comprueba (probado al menos con tres).
