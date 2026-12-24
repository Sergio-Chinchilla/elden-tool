# TAREA-025 · Estética de menú de Elden Ring

Estado: hecha (2026-12-24)
Depende de: TAREA-016

## Objetivo

Tarjetas, tablas, chips y botones dejan de parecer un panel web genérico (píldoras y esquinas redondeadas) y recuerdan a los menús de Elden Ring: casi negro, esquinas rectas, filetes dorados que se desvanecen en los extremos y selección iluminada con un degradado dorado.

Decidido con el usuario: dirección «menú del juego»; EB Garamond en nombres y textos; Cinzel solo en títulos; letra del sistema en cifras, filtros y cabeceras de tabla. **El aro animado de la portada no se toca** (`.hero-ring`, `ring-breathe`).

## Fuera de alcance

- Lógica, datos, rutas y formato de partida, salvo los dos arreglos del paso 9. No se quita ninguna función ni texto.
- Imágenes, iconos o tipografías del juego.

## Principios (si dudas, decide con esto)

1. **Una sola firma: el aro.** Marcar algo como hecho enciende un aro, como una gracia. Lo demás es callado.
2. **Filetes, no cajas.** Una lista es un menú: filas separadas por líneas que se desvanecen, sin caja por fila. Solo llevan caja los paneles flotantes (filtros, resumen de build, mapa).
3. **La luz indica estado.** El degradado dorado solo sale al pasar por encima, con foco o en lo elegido. Nunca de adorno.
4. **Sin mayúsculas espaciadas** en etiquetas y cabeceras de tabla: minúscula normal, 0,85 rem, `--muted`. (Marca y `.eyebrow` de la portada se quedan.)
5. Color por tipo de daño: un rombo pequeño + texto. Sin fondo ni borde.

## Pasos

### 1. Letra
`npm i @fontsource-variable/eb-garamond`; importarla en `src/main.tsx` junto a Cinzel. Añadir a `LICENSE`/avisos solo si ya se cita Cinzel en alguno (mismo formato).

### 2. Tokens (`:root` de `src/styles.css`)
- `--radius: 2px`.
- `--font-text: "EB Garamond Variable", "EB Garamond", Georgia, serif;` `--font-ui: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;`
- `body` usa `--font-text` a `1.125rem`/1.55 (Garamond es pequeña de ojo). Usan `--font-ui`: tablas (menos la celda del nombre), `button`, `.button`, `select`, `input`, `.chip`, `.filter-label`, `.badge`, `.pill`, `.nav`, `.results-count`, `.leaflet-tooltip`. Como `button`/`select`/`input` llevan `font: inherit`, ponles `font-family` y `font-size: 1rem` DESPUÉS de ese `font`.
- `--line: linear-gradient(to right, transparent, color-mix(in srgb, var(--accent) 45%, transparent) 12% 88%, transparent)`.
- `--line-soft`: igual, con 22 % en vez de 45 %.
- `--lit: linear-gradient(to right, color-mix(in srgb, var(--accent) 24%, transparent), color-mix(in srgb, var(--accent) 7%, transparent) 60%, transparent)`.
- Tema oscuro: `--bg: #0b0a08; --surface: #13110d; --surface-2: #1c1914;`. El resto y el tema claro, igual (en claro los tres valores de luz salen de `--accent`, así que funcionan solos).
- El degradado de `body` hoy se estira con el alto de la página y deja una franja vertical en las listas largas. Dale tamaño fijo: `radial-gradient(...) top / 100% 40rem no-repeat`.

### 3. Piezas comunes
- **Filete**: se pinta con `background-image: var(--line)` en 1px (`background: var(--line) bottom / 100% 1px no-repeat`), o `border-image`. No añadas elementos al HTML para eso.
- **`.page-title`**: filete debajo, de ancho completo, con 0,75 rem de aire. `.boss-region h3` y los `h3` de `.progress-group` usan `--line-soft` alineado a la izquierda (empieza en dorado y se desvanece a la derecha).
- **Botones**: rectos, borde `--border-strong`, fondo transparente. Hover y foco: `--lit` + borde `--accent`. Quitar los `translateY`. `.button-primary`: fondo `--accent`, texto `--on-accent`, sin cambios de tamaño.
- **`.chip span`**: recto, borde `--border`, fondo transparente. Marcado: borde `--accent`, fondo `--lit` y texto `--accent-strong`, más `box-shadow: inset 0 -2px var(--accent)`. Ya no es un bloque amarillo. Alto mínimo 2,75 rem intacto. `.chip-dot::before` pasa a rombo (cuadrado girado 45°).
- **`.active-chip`, `.count-badge`, `.badge`, `.item-card-badge`**: rectos. `.badge` sin borde fuerte, `padding` corto.
- **`.pill`**: sin fondo ni borde; rombo de 0,5 rem con `--pill` delante y texto `--text`. En el tema claro el rombo necesita 3:1 con el fondo: oscurece los que no lleguen.
- **`.grade`**: sin caja. Letra en Cinzel 1 rem/700: S y A `--accent-strong`, B y C `--accent`, D y E `--muted`.
- **`.switch`**: pista recta (radio 2 px) y mando cuadrado.
- **`select`**: `appearance: none` con flecha propia hecha con gradientes CSS, y `padding-right` suficiente.

### 4. La firma: casilla-aro
Todas las casillas visibles (`input[type="checkbox"]` que no estén dentro de `.chip` o `.switch`, que van ocultas):
- `appearance: none`, 1,5 rem, `border-radius: 50%`, borde 2 px `--border-strong`, fondo transparente.
- Hover: borde `--accent`.
- `:checked`: borde `--accent`; núcleo encendido con `radial-gradient(circle, var(--accent-strong) 0 28%, color-mix(in srgb, var(--accent) 35%, transparent) 45%, transparent 70%)` y `box-shadow: 0 0 12px var(--glow)`. Al marcarla, animación única `grace-light` de 450 ms (el halo crece de 0 a 14 px y se asienta). No debe dispararse al cargar la página en las ya marcadas: usa `transition` en `box-shadow`, `background-size` y `border-color`, no `animation`.
- `:disabled:checked` (deducido): borde discontinuo y opacidad 0,75; `cursor: not-allowed`.
- `@media (forced-colors: active)`: `appearance: auto`.
- El foco visible sigue siendo el `outline` general, con `border-radius: 50%`.

### 5. Tablas (`.weapon-table`, `.catalog-table`, `.table-scroll`)
- `.table-scroll` sin caja ni radio; conserva las sombras que avisan del desplazamiento (usa `--bg` en vez de `--surface`).
- Cabecera: fondo `--bg`, texto normal en `--muted`, filete `--line` debajo.
- Filas: separadas con `--line-soft` pintada en `tr` (no en cada celda, para que el desvanecido sea de la fila entera). Hover y `:focus-within`: `--lit`.
- Nombre: `--font-text`, 1,2 rem, peso 500, `--text`; pasa a `--accent-strong` en hover de la fila. Sin subrayado (es la única celda enlace); subrayado al enfocar.
- Los «—» van en `.faint`, también en la tabla de afinidades, que además pasa a usar `GradeMark`.
- **Hechizos** (`SpellsPage.tsx`): misma barra que Armas (`.catalog-toolbar` con buscador con `placeholder` y `aria-label`, y `ChoiceChips` para la categoría en vez del `select`), misma `.weapon-table` y mismos `data-label`. A menos de 48 rem cada fila es una ficha como en Armas (nombre, tipo, requisitos, PF, espacios), sin desplazamiento horizontal. Si hace falta una clave de texto nueva, en los tres idiomas; reutiliza las existentes si valen.
- Móvil: la ficha de cada fila pierde la caja; filete arriba y abajo, y los cinco atributos sin fondo, separados por aire.

### 6. Tarjetas
- **Portada (`.cards`/`.card`)**: menú de dos columnas (una por debajo de 48 rem). Cada entrada: título Cinzel 1,2 rem `--text`, descripción `--muted`, filete `--line-soft` debajo, sin caja. Hover/foco: `--lit`, título `--accent-strong`. `.cards` también se usa en Builds con `li.panel`: que ahí siga bien.
- **`ItemCard`**: fila horizontal: hueco cuadrado de 3,5 rem (`--surface-2`, borde 1 px `--border`, marco interior fino) con el aro o la foto dentro, y a la derecha nombre (`--font-text` 1,1 rem) y dato. Rejilla `minmax(min(100%, 15rem), 1fr)`. Hover: el borde del hueco y el aro se encienden. El DLC, en línea junto al dato, no en la esquina.
- **`.boss-card`**: sin caja, filete encima, casilla-aro **alineada arriba con el nombre** (hoy queda centrada a media tarjeta). Dos columnas desde 48 rem. Nombre `--font-text` 1,3 rem. Derrotado: nombre `--muted` y aro encendido; nada de fondo teñido.
- **`.bosses-progress progress`**: barra de 3 px, `appearance: none`, pista `--border`, avance `--accent`.
- **`.node-row`, `.build-item`, `.map-list-item`**: mismo lenguaje de fila (filete suave, `--lit` en hover; en `[aria-pressed="true"]`, `--lit` + línea izquierda de 2 px `--accent`).
- **`.panel`**: borde continuo 1 px `--border`, no discontinuo.

### 7. Ficha de arma y hechizo
- Atributos como en la pantalla de objeto del juego: en `WeaponPage`, los `dt/dd` de requisitos y escalado se sustituyen por una tabla pequeña (`.stat-table`) con columnas FOR/DES/INT/FE/ARC y filas Requisitos y Escalado (con `GradeMark`), con `scope` correctos. Daño, alteración, potencia y etiquetas siguen en el `dl`.
- Desde 64 rem, dos columnas: izquierda tabla + `dl`, derecha tabla de afinidades. «Dónde está» va debajo, a todo el ancho y antes de los hechizos potenciados. En móvil, en este orden: atributos, dónde está, afinidades, hechizos.
- El artículo ocupa todo el ancho (`align-items: stretch`).

### 8. Builds, Mapa y Progreso
- **Builds**: las listas y el resumen ocupan todo el ancho de su columna (hoy `.stack` los encoge y quedan bordes desalineados). Desde 64 rem, la columna de la build propia queda fija al bajar (`position: sticky`, debajo de la cabecera, con `max-height` y desplazamiento propio), para ver el efecto de cada objeto que se añade. Predefinidas: filas de menú (nombre, descripción, botón a la derecha), no tres cajas. `.build-stats`: sin caja por atributo; número en Cinzel, y los exigidos en `--accent-strong`.
- **Progreso**: `.player-panel` cerrado ocupa una sola línea (sin relleno vertical) y lleva un indicador de abierto/cerrado. El estado de cada fila es texto de color, sin píldora: disponible `--accent`; hecho, deducido y bloqueado `--muted`; perdido, tachado como ahora.
- **Mapa**: botones + y − de Leaflet con los colores del tema (fondo `--surface`, texto `--text`, borde `--border`, 44 px). En escritorio `.game-map` crece hasta `calc(100dvh - 12rem)` y la lista lateral no pasa de ese alto.

### 9. Dos arreglos pequeños que se ven
- **Notas internas a la vista**: los avisos «VERIFICAR …» de `data/curated` son para el editor y hoy los lee cualquier visitante en Bosses y Progreso. En `scripts/build-data.ts`, al compilar, quita de los textos localizados (`notes`, `description`) desde «VERIFICAR» hasta el final; si el texto queda vacío, quita el campo. Función pura en `scripts/lib/`, con test. Los YAML no se tocan. Antes, comprueba que la nota va siempre al final del texto; si alguna no, dilo.
- **Importar partida con teclado** (`SettingsPage.tsx`): el `input type="file"` lleva `hidden` y no se puede enfocar. Usa `className="visually-hidden"` y muestra el foco en su `label.button` con `:focus-within`.

### 10. Limpieza
Quita de `styles.css` lo que quede sin uso (compruébalo con grep en `src`). No dejes reglas antiguas anuladas por otras nuevas al final: edita cada regla en su sitio.

## Tests
Los existentes en verde. Si cambia la salida de algún componente con test, actualizar el test sin rebajar lo que comprueba.

## Criterios de aceptación
- [x] Portada: el aro y su animación, idénticos.
- [x] Contraste AA en los dos temas (texto 4,5:1; bordes de controles 3:1).
- [x] Todo control mide al menos 44 px de zona pulsable y se ve el foco.
- [x] 390 px sin desplazamiento horizontal en ninguna sección.
- [x] `npm run check` y `npm run build` en verde.
