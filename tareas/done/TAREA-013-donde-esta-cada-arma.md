# TAREA-013 · Fragmento de mapa e instrucciones en la ficha de cada arma

Estado: hecha (2026-12-24)
Depende de: TAREA-012.

## Objetivo

La ficha de cada arma, escudo, catalizador y hechizo gana la sección **«Dónde está»**:

- Un **fragmento del mapa** donde siempre se ven el objeto y su gracia de referencia, los dos con su nombre y unidos por una línea.
- **Instrucciones** en pasos. Ejemplo real de la Uchigatana:
  1. Viaja a la gracia «Catacumbas de la Muerte».
  2. Avanza unos 90 m al suroeste.
  3. Está en el interior: la distancia es en línea recta y puede ser en otra planta.
  4. Recógelo del suelo, de un cadáver o de un cofre.
- Si se consigue en varios sitios, unos chips para elegir («1 · Tienda», «2 · Botín»…).
- El texto escrito a mano en `acquisition.description`, si existe, debajo de los pasos.
- Un botón **«Ver en el mapa»** que abre la sección Mapa centrada en ese punto.

## Contexto

- El encuadre se calcula con `fitBounds` sobre los dos puntos, con margen para las etiquetas. Por eso la gracia siempre queda dentro.
- Los datos del mapa se descargan al abrir la primera ficha; mientras tanto se ve «Cargando…».
- En `WeaponPage.tsx` desaparece la fila «Cómo conseguirlo» de la tabla de datos: ahora forma parte de «Dónde está».

## Fuera de alcance

- Capturas de pantalla o rutas dibujadas por el terreno.
- Redactar descripciones a mano: es trabajo del editor.

## Cómo aplicarla

El código de referencia está en `tareas/referencia/TAREA-013.patch` y ya está probado (ver «Estado de la prueba»). No lo reescribas a mano: aplícalo, revísalo y complétalo con los pasos que no van en el parche.

```bash
git apply --check tareas/referencia/TAREA-013.patch   # no debe decir nada
git apply tareas/referencia/TAREA-013.patch
```

Si `--check` falla, el código ha cambiado desde el commit `b736946`: usa `git apply --3way`, resuelve el conflicto respetando lo que haya en `main` y explícalo. Si no se puede sin rediseñar, para y avisa.

## Pasos

1. **Aplicar el parche.** Contiene `src/components/map/ItemPlaces.tsx` (la sección), `src/components/map/PlaceSnippet.tsx` (el fragmento) y los cambios en `WeaponPage.tsx` y `SpellPage.tsx`.
2. **Comprobar que la clave `catalog.detail.howToGet` ya no se usa** (`grep -rn howToGet src`) y, si es así, quitarla de los tres ficheros de `data/i18n`.
3. **Probar** estas fichas en el navegador:

| Ficha | Qué comprobar |
| --- | --- |
| `/#/weapons/uchigatana` | Interior, un solo sitio |
| `/#/weapons/bloodhounds-fang` | Aire libre, recompensa |
| `/#/weapons/brass-shield` | Varios sitios, con chips; botín con probabilidad |
| `/#/weapons/axe-of-godrick` | Recuerdo: nombra a Godrick y a Enia |
| `/#/weapons/rogiers-rapier` | Sin ubicación: mensaje «Todavía no tenemos la ubicación» |
| `/#/spells/rock-sling` | Hechizo |

## Criterios de aceptación

- [ ] En todas las fichas con ubicación se ve la gracia con su nombre dentro del fragmento, también a 390 px.
- [ ] Al cambiar de chip cambian el fragmento y los pasos.
- [ ] «Ver en el mapa» abre el mapa correcto, incluido el subsuelo y el DLC.
- [ ] Al pasar de una ficha a otra no queda el mapa anterior.
- [ ] Las etiquetas no se pisan ni se cortan; si pasa con algún nombre largo, ajustar el margen en `PlaceSnippet`.
- [ ] `npm run check` y `npm run build` en verde; consola sin errores.

## Estado de la prueba

Probada con la Uchigatana, el Colmillo de sabueso (escritorio) y el Escudo de latón (390 px). El resto de fichas de la tabla queda por mirar en el navegador.

## Explicación esperada

- Traza de abrir una ficha: ruta → `WeaponPage` → `ItemPlaces` → `useMapData` → `describePlace` → `PlaceSnippet`.
- Por qué el componente lleva `key={item.id}`.
