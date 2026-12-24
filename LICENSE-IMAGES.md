# Imágenes del juego

Las imágenes de `public/media/game/` (mapas, iconos, capturas y cualquier otro recurso gráfico
de ELDEN RING) son propiedad de **FromSoftware, Inc.** y **Bandai Namco Entertainment Inc.**

- **No** están cubiertas por la licencia MIT (`LICENSE`) ni por CC BY-SA 4.0 (`LICENSE-DATA`).
- Se usan sin permiso expreso, con fines informativos, en un proyecto de fans gratuito,
  sin anuncios ni ánimo de lucro, que no está afiliado a sus propietarios.
- Quien reutilice este repositorio no recibe ningún derecho sobre ellas.

## Pedir la retirada

Si eres titular de los derechos (o los representas) y quieres que se retire alguna imagen:

- Abre una incidencia con el formulario «Petición de retirada»:
  https://github.com/Sergio-Chinchilla/elden-tool/issues/new?template=retirada-de-contenido.yml
- O usa el procedimiento de GitHub para avisos de derechos de autor (DMCA).

Se atenderá en cuanto se reciba.

## Procedimiento interno (para el mantenedor)

1. **Inmediato, todas las imágenes:** poner `GAME_IMAGES_ENABLED = false` en `src/media.ts`
   y publicar. La web deja de mostrarlas.
2. **Una imagen concreta:** borrar su fichero de `public/media/game/`. `npm run data:validate`
   dirá qué registros la usan; quitarles el campo `image` y publicar.
3. **Todas definitivamente:** borrar `public/media/game/*` (salvo `LEEME.md`) y los campos `image`.
   **Antes de borrar la carpeta**, `GAME_IMAGES_ENABLED` tiene que estar en `false` y quedarse así:
   `data/generated/map-tiles.json` sigue listando las casillas del mapa y la web las pediría (errores 404).
4. Los ficheros siguen en el historial de git. Si la petición lo exige, reescribir el historial
   (por ejemplo con `git filter-repo --path public/media/game --invert-paths`) y forzar el push.
   Es una operación destructiva: hacerla solo a propósito.
