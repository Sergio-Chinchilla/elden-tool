# TAREA-011 · Importar ubicaciones: gracias, bosses, objetos y casillas del mapa

Estado: hecha (2026-12-24)
Depende de: ninguna. La necesitan la 012 y la 013.

## Objetivo

Hoy ningún arma tiene ubicación (`item-extras.yaml` está vacío) y los lugares de gracia no existen en los datos. Al terminar, el proyecto tendrá, importados de los ficheros del juego:

| Dato | Cantidad | Fichero |
| --- | --- | --- |
| Lugares de gracia | 418 | `data/generated/graces.json` |
| Puntos donde se pelea contra un boss | 200 | `data/generated/boss-markers.json` |
| Objetos con ubicación | 513 de 556 (juego base) y 113 de 144 (DLC) | `data/generated/item-locations.json` |
| Casillas de imagen del mapa | 859 (14 MB) | `public/media/game/map/` + `data/generated/map-tiles.json` |

De los 385 armas, escudos y catalizadores del juego base, 363 quedan con ubicación (94 %).

## Contexto

- **Fuentes**, todas fijadas a un commit:
  - `EthanShoeDev/elden-ring-compass`: posiciones, traslado de mazmorras al mapa y casillas de imagen.
  - `pwalk0119/tarnishedbot` (ya la usa `import-catalog.ts`): lotes, tiendas y NPC.
  - `elden-ring-data/msg` (ya la usa `import-catalog.ts`): nombres oficiales en español de gracias, bosses y NPC.
- **Coordenadas**: píxeles sobre un mapa de 10496 × 10496; 1 píxel = 1 metro. La x crece hacia el este y la y hacia el sur. Las mazmorras se trasladan al mapa con la tabla del propio juego.
- **Gracia de referencia**: se calcula al importar. Dentro de una mazmorra es la de esa mazmorra; al aire libre, la más cercana al aire libre. Se guarda con distancia y rumbo.
- **Origen de cada sitio** (`source`): `pickup` (suelo o cofre), `reward` (boss o evento), `remembrance` (recuerdo que se cambia con Enia), `shop` y `drop` (botín al azar). Como máximo 6 sitios por objeto; los que sobran se cuentan en `more`.
- Los ids usan el identificador interno del juego (`grace-76100`, `boss-10000800`) porque no cambia entre versiones.
- Los datos del mapa van en su propio fichero `public/data/map.<hash>.json`, que la web solo descarga al abrir el mapa o una ficha.

## Fuera de alcance

- Interfaz: tareas 012 y 013.
- Ubicaciones de armaduras, talismanes y consumibles.

## Cómo aplicarla

El código de referencia está en `tareas/referencia/TAREA-011.patch` y ya está probado (ver «Estado de la prueba»). No lo reescribas a mano: aplícalo, revísalo y complétalo con los pasos que no van en el parche.

```bash
git apply --check tareas/referencia/TAREA-011.patch   # no debe decir nada
git apply tareas/referencia/TAREA-011.patch
```

Si `--check` falla, el código ha cambiado desde el commit `b736946`: usa `git apply --3way`, resuelve el conflicto respetando lo que haya en `main` y explícalo. Si no se puede sin rediseñar, para y avisa.

## Pasos

1. **Aplicar el parche.** Contiene:
   - `src/model/location.ts` (nuevo): esquemas `Grace`, `BossMarker`, `ItemPlace`, `ItemLocations`, `MapData`.
   - `src/model/progress.ts`: campo opcional `marker` en `Boss`. `src/model/catalog.ts`: campo opcional `grace` en `Acquisition`.
   - `src/model/integrity.ts`: `checkMapIntegrity` (gracias, puntos y objetos que existen; dos bosses no comparten punto).
   - `scripts/lib/locations.ts`, `scripts/import-locations.ts` y `scripts/import-map-tiles.ts` (nuevos).
   - `scripts/build-data.ts`, `validate-data.ts`, `lib/data.ts`: leen y validan los datos del mapa.
   - `scripts/build-cms-config.ts` y `lib/cms-index.ts`: desplegables «Punto en el mapa» (bosses) y «Gracia más cercana» (objetos) en el editor.
   - `data/curated/bosses.yaml`: `marker` en 31 de los 32 bosses. El Vástago injertado se queda sin él: la Capilla de la espera no está en el mapa del juego.
   - `.github/workflows/ci.yml` y `.prettierignore`: incluyen los índices nuevos del editor.
   - `tests/locations.test.ts`.
2. **`package.json`** — añadir los dos comandos:

   ```bash
   npm pkg set scripts.data:locations="tsx scripts/import-locations.ts" scripts.data:tiles="tsx scripts/import-map-tiles.ts"
   ```

3. **Generar los datos**, en este orden:

   ```bash
   npm run data:locations
   npm run data:tiles
   npm run data:schemas
   npm run cms:config
   ```

4. **`data/generated/NOTICE.md`** — añadir un párrafo que diga:
   - que `graces.json`, `boss-markers.json`, `item-locations.json` y `map-tiles.json` salen de elden-ring-compass (commit `43ea226`), combinados con los parámetros y textos ya citados;
   - que ese repositorio no indica licencia;
   - que las casillas son imágenes del juego y se rigen por `LICENSE-IMAGES.md`.
5. **`docs/modelo-de-datos.drawio`** — añadir en el mismo diagrama las cajas `Grace`, `BossMarker` e `ItemLocations`, con las flechas `Boss.marker → BossMarker`, `ItemPlace.grace → Grace` e `ItemLocations.id → CatalogItem`.
6. **Confirmar que `git status` incluye** `public/media/game/map/`: las casillas se suben al repositorio.

## Limitaciones conocidas (no intentes arreglarlas aquí)

- El importador escribe en la consola la lista de los 74 objetos sin ubicación: los da un NPC en una misión o la fuente no trae su sitio. Se completan a mano en el editor con «Cómo conseguirlo».
- La Dark Moon Greatsword venía mal situada en la fuente y se corrige en `LOT_FIXES`. Puede haber algún otro caso entre los `reward`: se arreglan añadiendo una línea a esa misma tabla.
- Nueve objetos tienen posición aproximada (`approx: true`).

## Criterios de aceptación

- [ ] `npm run data:locations` termina con «418 gracias y 200 bosses» y «base: 513 de 556».
- [ ] `npm run data:tiles` lista 471, 185 y 203 casillas.
- [ ] `npm run check` (123 tests) y `npm run build` en verde.
- [ ] Con `GAME_IMAGES_ENABLED = false` no cambia nada en los datos.
- [ ] `NOTICE.md` y el diagrama actualizados.

## Estado de la prueba

Probada el 2026-12-24 en un clon limpio del commit `b736946`. Los tests comprueban sitios conocidos: Uchigatana (Catacumbas de la Muerte), Moonveil (galería de Gael), Claymore (Castillo de Morne), antorcha (Kalé, Iglesia de Elleh) y hacha de Godrick (recuerdo de Godrick).

## Explicación esperada

- Cómo se pasa de «casilla + posición local» a un píxel del mapa, con un ejemplo numérico.
- Traza de `npm run data:locations`: descarga → `parseCompassList` → `convertLocations` → validación con Zod → ficheros.
- Por qué los datos del mapa van en un fichero aparte.
