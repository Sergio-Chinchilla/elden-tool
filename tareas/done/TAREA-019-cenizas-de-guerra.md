# TAREA-019 · Cenizas de guerra

Estado: hecha (2026-12-24)
Depende de: TAREA-015, TAREA-013

## Objetivo

Las cenizas de guerra están en el catálogo, con su ficha, dónde se consiguen y en qué armas se pueden poner, y se pueden añadir a una build.

## Pasos

1. `scripts/import-catalog.ts` y `scripts/lib/ashes.ts` (nuevo, puro) — importar de `EquipParamGem.csv` y `SwordArtsParam.csv` (mismo repositorio y commit que los demás parámetros): nombre inglés, nombre español oficial (`GemName.fmg`; el DLC queda en inglés), afinidad que da (`defaultWepAttr`), coste de PF y tipos de arma (`canMountWep_*`, cruzados con los `subtype` del catálogo). Descartar las filas de prueba o sin nombre. Comprobar cada columna con tres cenizas conocidas (por ejemplo, Lion's Claw, Hoarfrost Stomp y Bloodhound's Step) antes de darla por buena. Salida: `data/generated/ashes-of-war.json`.
2. Modelo (`src/model/catalog.ts`): campos opcionales `affinity` y `mountsOn: string[]` para `category: "ash-of-war"`. Regenerar esquemas y configuración del editor.
3. `scripts/import-locations.ts` / `scripts/lib/locations.ts` — ubicaciones de las cenizas (`itemType` de ceniza en los emplazamientos, categoría de ceniza en los lotes y tipo de ceniza en las tiendas; comprobar los códigos con cenizas de sitio conocido). Los objetos que ya tenían ubicación no pueden cambiar.
4. `/ashes` y `/ashes/:id` — lista con buscador, afinidad y tipo de arma, siguiendo la tabla de Encanteris, y ficha con «Dónde está» y los tipos de arma. En la ficha de un arma que admite cenizas, enlace a la lista ya filtrada por su tipo. En el Mapa, una capa más.
5. Builds: se pueden añadir. Cada arma infundible de la build puede llevar una ceniza compatible; al elegirla se propone su afinidad. Solo salen las compatibles. Esto cambia la partida guardada: subir `SAVE_SCHEMA_VERSION`, migración con test, y el enlace para compartir la incluye (los enlaces antiguos siguen funcionando).
6. `NOTICE.md`, `DOCUMENTATION.md`, `README.md`, `docs/` y el diagrama.

## Tests

Conversor, compatibilidad arma–ceniza, migración, enlace antiguo y nuevo, y ubicaciones conocidas.

## Criterios de aceptación

- [x] Ningún id del catálogo cambia ni choca (si coincide con otro, sufijo `-ash-of-war`).
- [x] `npm run check` y `npm run build` en verde.
