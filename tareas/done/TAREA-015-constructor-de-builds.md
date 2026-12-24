# TAREA-015 · Constructor de builds

Estado: hecha (2026-12-24)
Depende de: TAREA-014 (usa los atributos del personaje).

## Objetivo

La sección **Builds** (`/#/builds`) deja de estar «En construcción»:

- **Buscar y añadir** armas, escudos, catalizadores y hechizos, filtrando por categoría y etiquetas. Dentro de un tipo de etiqueta basta con una; entre tipos se exigen todos. Así «Congelación + Muerte + INT» da builds mixtas.
- **Afinidad** por arma, con su escalado.
- **Lo que necesitas**: atributos mínimos, nivel mínimo, mejor clase inicial, huecos de memoria y qué le falta a tu personaje.
- **A dos manos**: recalcula la Fuerza necesaria. Las armas que van en pareja no se benefician.
- **Tres builds predefinidas**: Rayo de fe, Sangrado DES/ARC y Hechicero de hielo.
- **Compartir con un enlace**. Quien lo abre ve la build sin perder la suya, y puede quedársela.

## Contexto

- **Etiquetas automáticas** (`scripts/lib/auto-tags.ts`): elemento, alteración y atributo se deducen de los datos al compilar. Las de `item-extras.yaml` se suman. Sin esto el filtro estaría vacío, porque aún no hay ningún objeto etiquetado a mano.
- **Clases iniciales**: atributos de `CharaInitParam`; un test comprueba que la suma cuadra con el nivel.
- **Cambia el formato de la partida** (versión 1 → 2): la build gana nombre, «a dos manos» y clase. La migración está incluida.
- El enlace lleva el JSON en base64url sin comprimir: con 10 objetos ocupa unos cientos de caracteres.

## Fuera de alcance

- Daño (AR): v1.x.
- Cenizas de guerra (TAREA-019), talismanes y armaduras.
- «Solo lo que puedo conseguir ya»: falta rellenar los requisitos de obtención.
- Varias builds guardadas a la vez.

## Cómo aplicarla

El código de referencia está en `tareas/referencia/TAREA-015.patch` y ya está probado (ver «Estado de la prueba»). No lo reescribas a mano: aplícalo, revísalo y complétalo con los pasos que no van en el parche.

```bash
git apply --check tareas/referencia/TAREA-015.patch   # no debe decir nada
git apply tareas/referencia/TAREA-015.patch
```

Si `--check` falla, el código ha cambiado desde el commit `b736946`: usa `git apply --3way`, resuelve el conflicto respetando lo que haya en `main` y explícalo. Si no se puede sin rediseñar, para y avisa.

## Pasos

1. **Aplicar el parche.** Contiene:
   - `src/builds/index.ts` (cálculos y enlace), `src/pages/BuildsPage.tsx`
   - `scripts/lib/auto-tags.ts` y su uso en `build-data.ts`
   - `scripts/lib/regulation.ts` y `src/model/catalog.ts`: campo `paired`
   - `src/model/save.ts`, `src/storage/migrations.ts`, `src/storage/save.ts`: versión 2
   - `data/curated/builds.yaml`, textos, estilos y tests
2. **Regenerar**: `npm run data:import`, `npm run data:schemas`. En `weapons.json` solo deben aparecer 42 líneas nuevas, todas `"paired": true`.
3. **`docs/modelo-de-datos.drawio`**: añadir los campos nuevos de la build guardada.
4. **Probar en el navegador** y revisar el diseño con las skills de `CLAUDE.md`.

## Criterios de aceptación

- [ ] «Hechicero de hielo» da nivel mínimo 31 con Astrólogo y 3 huecos de memoria, con «a dos manos» activado.
- [ ] Combinar etiquetas de dos tipos reduce los resultados; añadir otra del mismo tipo los amplía.
- [ ] El enlace copiado, abierto en una ventana privada, muestra la misma build. Un enlace roto avisa y no borra nada.
- [ ] Una partida de la versión 1 con progreso se carga sin perder nada.
- [ ] Cambiar por una predefinida pide confirmación si ya hay una build.
- [ ] `npm run check` (155 tests) y `npm run build` en verde; sin desplazamiento horizontal a 390 px.

## A verificar

Los nombres en español de las clases iniciales (`class.*` en `es.json`) no están contrastados con el juego.

## Estado de la prueba

Probada en escritorio y a 390 px: cargar una predefinida, «a dos manos» y migrar una partida de la versión 1. El enlace compartido solo está probado con tests, no en el navegador.

## Explicación esperada

- De dónde sale el nivel mínimo, con un ejemplo hecho a mano.
- Traza de abrir un enlace compartido.
- Qué es una migración y qué pasaría sin ella.
