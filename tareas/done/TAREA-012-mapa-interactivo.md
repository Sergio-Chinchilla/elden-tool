# TAREA-012 · Mapa interactivo con filtros

Estado: hecha (2026-12-24)
Depende de: TAREA-011.

## Objetivo

Una sección nueva, **Mapa** (`/#/map`), donde se ven las ubicaciones de armas, bosses y gracias y se puede interactuar con ellas:

- **Tres mapas**: superficie, subsuelo y Reino de las Sombras (DLC), cada uno con el número de puntos que pasan los filtros.
- **Capas** que se encienden y apagan: armas, escudos, catalizadores, hechizos, bosses y gracias. Para ver solo armas se deja encendida solo esa capa. Al entrar están activas armas, bosses y gracias.
- **Buscador** por nombre en cualquier idioma, sin acentos.
- **Interruptores**: incluir el botín de enemigos comunes (apagado al entrar) y ocultar los bosses derrotados.
- Al pulsar un punto, el mapa se centra en él y aparece su ficha: instrucciones para llegar y enlace al arma, o casilla «Derrotado» si es un boss de nuestros datos.
- **Lista de resultados** junto al mapa: hace lo mismo que pulsar un punto, así que todo se puede usar con teclado.
- Los filtros y el punto elegido van en la URL.

## Contexto

- **Leaflet 1.9.4** (licencia BSD-2), sin `react-leaflet`: solo hacen falta dos componentes y así hay una dependencia menos.
- La página se carga con `lazy()`, para que Leaflet (45 KB comprimido) no pese en el resto de la web.
- `src/map/` es código puro y testeable, salvo `leaflet.ts`:
  - `pins.ts`: construir puntos, filtrar, contar y leer o escribir la URL.
  - `directions.ts`: convierte un sitio en instrucciones traducibles.
  - `leaflet.ts`: coordenadas, capa de imagen y colores.
- La capa de imagen solo pide las casillas que existen; así no hay errores 404 en la consola. Con `GAME_IMAGES_ENABLED = false` se ven los puntos sobre fondo oscuro.

## Fuera de alcance

- Marcar gracias visitadas u objetos recogidos.
- Modo sin spoilers en el mapa (TAREA-018).
- Rutas o caminos entre puntos.

## Cómo aplicarla

El código de referencia está en `tareas/referencia/TAREA-012.patch` y ya está probado (ver «Estado de la prueba»). No lo reescribas a mano: aplícalo, revísalo y complétalo con los pasos que no van en el parche.

```bash
git apply --check tareas/referencia/TAREA-012.patch   # no debe decir nada
git apply tareas/referencia/TAREA-012.patch
```

Si `--check` falla, el código ha cambiado desde el commit `b736946`: usa `git apply --3way`, resuelve el conflicto respetando lo que haya en `main` y explícalo. Si no se puede sin rediseñar, para y avisa.

## Pasos

1. **Instalar Leaflet**: `npm i leaflet@^1.9.4` y `npm i -D @types/leaflet@^1.9.23`.
2. **Aplicar el parche.** Contiene:
   - `src/map/pins.ts`, `src/map/directions.ts`, `src/map/leaflet.ts`
   - `src/data/loadMap.ts`, `src/hooks/useMapData.ts`: descarga única de los datos del mapa
   - `src/components/map/GameMap.tsx`, `src/pages/MapPage.tsx`
   - `src/App.tsx`, `src/sections.ts`: ruta y entrada de menú, entre Bosses y Finales
   - textos en `ca`, `es` y `en`, incluidos los que usa la TAREA-013
   - estilos al final de `src/styles.css`
   - `tests/map-pins.test.ts`
3. **Probar en el navegador** y revisar el diseño con las skills de `CLAUDE.md`. Se puede pulir el aspecto, pero no quitar funciones.

## Criterios de aceptación

- [ ] Con solo «Armas» encendida no se ve ningún boss ni gracia; lo mismo con cada una de las otras capas.
- [ ] Con todas las capas apagadas el mapa se ve vacío y, al recargar, sigue así.
- [ ] Buscar «espadon» encuentra «Espadón».
- [ ] `/#/map?layers=weapon&pin=moonveil:0` abre centrado en la Moonveil, con el anillo y su ficha.
- [ ] Marcar un boss como derrotado en el mapa lo marca también en la sección Bosses.
- [ ] Se puede elegir un resultado de la lista usando solo el teclado.
- [ ] A 390 px no hay desplazamiento horizontal y la consola no tiene errores, en tema claro y oscuro.
- [ ] `npm run check` (131 tests) y `npm run build` en verde.

## Estado de la prueba

Probada sobre la 011 en escritorio (1300 px) y móvil (390 px), en tema oscuro, sin errores en la consola. El tema claro queda por revisar.

## Explicación esperada

- Qué hace `useEffect` en `GameMap` y por qué Leaflet necesita `useRef`.
- Traza de pulsar un punto: clic → URL (`pin=…`) → `selected` → anillo, desplazamiento y ficha.
- Qué es `lazy()` y qué se gana con ello.
