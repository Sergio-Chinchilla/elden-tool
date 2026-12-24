# TAREA-026 · Ver las fotos del juego

Estado: hecha (2026-12-24)
Depende de: TAREA-003, TAREA-025

## Objetivo

Las fotos subidas desde el editor se ven en las fichas de arma y hechizo, en las tarjetas y en la lista de bosses. Donde no hay foto sale el aro. Todas siguen en `public/media/game/` y se apagan con `GAME_IMAGES_ENABLED`.

## Contexto

- `image` (`{ src, source }`) ya existe en objetos y nodos (`src/model/common.ts`), pero ninguna página lo usa.
- `src/components/GameImage.tsx` existe sin usar; `ItemCard` tiene su propio `<img>` y recibe una ruta suelta (`imageSrc`), que se salta el interruptor.

## Fuera de alcance

Modelo, editor, fotos de NPC y zonas, tabla de Armes/Encanteris y Builds. No añadir ninguna imagen al repositorio.

## Pasos

1. `src/components/GameImage.tsx` — hueco cuadrado (`<span className="game-slot">`, más la clase opcional `className`) con la foto o, si no hay, está desactivada o falla la carga, el aro (`<span className="game-slot-ring" aria-hidden="true" />`). Props: `image: GameImage | undefined` y `className?`. `alt=""` siempre (el nombre va escrito al lado), así que se quita la prop `alt`. Mantiene `gameImageSrc`, `loading="lazy"` y `onError`. Guarda en el estado la ruta que falló (no un booleano): así, al pasar de una ficha a otra, un fallo no oculta la foto siguiente.
2. `src/components/ItemCard.tsx` — cambia `imageSrc?: string` por `image?: GameImage` y pinta `<GameImage image={image} />`. Quita su `useState` y su `<img>`.
3. `src/pages/WeaponPage.tsx` y `src/pages/SpellPage.tsx` — pasa `image` a cada `ItemCard`; en la cabecera, `<GameImage image={…} className="game-slot-lg" />` a la izquierda del bloque de título, nombre en inglés y etiquetas (cabecera con clase `sheet-head`).
4. `src/pages/BossesPage.tsx` — `<GameImage image={boss.image} className="game-slot-md" />` como último hijo de `.boss-card`, a la derecha (lejos de la casilla, que también es un aro).
5. `src/styles.css` — renombra `.item-card-media` → `.game-slot` y `.item-card-placeholder` → `.game-slot-ring` (también en los `:hover`, y en cualquier otra regla que los nombre). `.game-slot-md`: 4.5rem. `.game-slot-lg`: 9rem, 6rem por debajo de 40rem. `.sheet-head`: flex, `align-items: center`, hueco 1.25rem, y el bloque de texto con `flex: 1; min-width: 0`. El filete bajo `.page-title` sigue ocupando el ancho de ese bloque. Sin foto, el aro de `-md` y `-lg` va más apagado que en las tarjetas (sin resplandor exterior) para no competir con la casilla ni con el título. `object-fit: contain`.
6. `LICENSE-IMAGES.md`, procedimiento interno, paso 3 — avisa: antes de borrar la carpeta, el interruptor tiene que estar en `false` y quedarse así, porque `data/generated/map-tiles.json` sigue listando las casillas del mapa y la web las pediría (errores 404).
7. `tests/game-images.test.ts` — nuevo test: recorre `public/` y `src/` y falla, con la lista, si hay imágenes `.webp/.png/.jpg/.jpeg/.gif/.avif/.bmp` fuera de `public/media/game/`.
8. `docs/como-funciona.md` y `DOCUMENTATION.md` — actualiza lo que mencione `GameImage`, `imageSrc` o las clases renombradas, y las líneas citadas que se muevan.

## Criterios de aceptación

- [x] Con foto: se ve en ficha, tarjeta y Bosses. Sin foto o con foto rota: aro.
- [x] Con `GAME_IMAGES_ENABLED = false` no se pide ninguna imagen.
- [x] Sin desbordes a 320, 390 y 1300 px, en ambos temas, sin errores en consola.
- [x] `npm run check` y `npm run build` en verde.

## Explicación esperada

Por qué hay un único componente para las fotos, y el recorrido desde el YAML hasta el `<img>`.
