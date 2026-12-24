# TAREA-016 · Nombres oficiales, README y documentación al día

Estado: hecha (2026-12-24)
Depende de: TAREA-015 (el README describe lo que hacen las tareas 011 a 015).

## Objetivo

1. **Nombres en español**: 45 nombres de bosses, NPC, regiones, zonas y objetos clave pasan a ser los del texto oficial del juego. Se quita la marca `VERIFICAR nombre ES` de los confirmados.
2. **README, CLAUDE.md y DOCUMENTATION.md** dejan de contradecirse y describen el estado real.
3. **Enlaces a Fextralife** fuera de `zones.yaml`, como manda `CLAUDE.md`.

## Contexto

- Los nombres salen de `NpcName.fmg`, `PlaceName.fmg` y `GoodsName.fmg`, el mismo volcado que ya usa el importador. Algunos ejemplos:

| Antes | Oficial |
| --- | --- |
| Engendro leonino | Bastardo leonino |
| Cabeza de calabaza loca | Lunático calabezudo |
| Patches | Parches |
| Cumbres de los Gigantes | Picos de los gigantes |
| Farum Azula Derruida | Farum Azula, la ciudad en ruinas |

- «Caballero Bernahl» no se cambia: el volcado dice «Berhnahl», que parece una errata.
- El README decía «No usa imágenes, iconos, mapas…», pero la TAREA-003 permitió imágenes con aviso y retirada, y ahora hay mapa.

## Cómo aplicarla

El código de referencia está en `tareas/referencia/TAREA-016.patch` y ya está probado (ver «Estado de la prueba»). No lo reescribas a mano: aplícalo, revísalo y complétalo con los pasos que no van en el parche.

```bash
git apply --check tareas/referencia/TAREA-016.patch   # no debe decir nada
git apply tareas/referencia/TAREA-016.patch
```

Si `--check` falla, el código ha cambiado desde el commit `b736946`: usa `git apply --3way`, resuelve el conflicto respetando lo que haya en `main` y explícalo. Si no se puede sin rediseñar, para y avisa.

## Pasos

1. **Aplicar el parche.** Contiene los YAML de `data/curated`, `README.md`, `CLAUDE.md` y `DOCUMENTATION.md`.
2. **`data/curated/zones.yaml`** — sustituir cada `wikiUrl` de `eldenring.wiki.fextralife.com` por la página equivalente de `eldenring.wiki.gg`. Abrir cada una para confirmar que existe; si no existe, quitar el campo. En el comentario de cabecera, marcar los niveles como pendientes de contrastar, porque se leyeron de un mapa de Fextralife.
3. **Textos que mencionan nombres antiguos** — buscar en `data/curated` y `docs/` los nombres de la columna «Antes» y los demás que cambia el parche, y corregir las menciones dentro de notas y nombres de pasos.
4. **`docs/como-funciona.md`** — añadir una sección breve por cada pieza nueva: mapa, motor de progreso y builds, con su traza.
5. **`docs/guia-colaborador.md`** — explicar los dos desplegables nuevos del editor: «Punto en el mapa» y «Gracia más cercana».
6. **Regenerar**: `npm run cms:config`.

## Criterios de aceptación

- [ ] `grep -rni fextralife data/curated` solo encuentra, como mucho, el comentario de cabecera de `zones.yaml`.
- [ ] El README no afirma nada que la web no haga.
- [ ] `npm run check` y `npm run build` en verde.

## Estado de la prueba

El parche está probado con `npm run check` y `npm run build`. Los pasos 2 a 5 no van en el parche.

## Explicación esperada

Lista de nombres cambiados y de enlaces que no se han podido sustituir.
