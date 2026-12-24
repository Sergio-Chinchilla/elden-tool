# TAREA-018 · Sin spoilers en toda la web

Estado: hecha (2026-12-24)
Depende de: TAREA-014, TAREA-027

## Objetivo

Con el modo sin spoilers, Bosses, Mapa, «Dónde está» y el aviso de requisitos ocultan lo mismo que Progreso. Quien quiera ver un nombre concreto puede revelarlo.

## Contexto

`isSpoiler(node, progress, tier)` (`src/engine/index.ts`) ya decide qué se oculta, pero cada pantalla lo aplica a su manera o no lo aplica. El modo viene activado de serie, así que ocultar sin salida sería molesto.

## Pasos

1. `src/hooks/useSpoilers.ts` (nuevo) — `useSpoilers()` devuelve `{ isHidden(id), nameOf(id), reveal(id) }`. `isHidden` es falso si el modo está apagado, si el nodo se ha revelado o si `isSpoiler` es falso; vale para nodos y NPC (un NPC se oculta por su `spoilerTier` si supera el alcanzado y ninguno de sus pasos está completado). `nameOf` devuelve «???» para lo oculto. Lo revelado vive en un contexto en memoria: no se guarda en la partida.
2. Progreso, Bosses, Mapa, el aviso (`RequirementsDialog`) y `ConditionView` usan ese hook. Se borran las comprobaciones sueltas.
3. Fila de Bosses oculta: «???», región, zona (o «???» si también se oculta) y nivel; sin nombre inglés, notas, foto, requisitos ni enlace a la wiki. Un botón «Mostra» la revela. El buscador no encuentra lo oculto por su nombre.
4. Mapa: el pin de un boss oculto dice «???» en el listado, la tarjeta y la etiqueta, con el mismo botón. Los pines de armas, hechizos y gracias no se ocultan (no tienen nivel de spoiler).
5. Misiones en Progreso: NPC oculto → «???» en el encabezado, y sus pasos también.
6. En el aviso de requisitos, lo oculto sale como «???», con «Mostra els noms» para revelarlos todos: nadie debería aceptar una lista a ciegas.
7. Textos en los tres idiomas y `docs/`.

## Tests

Función pura que decide lo oculto (nodo, NPC, revelado, modo apagado) y la búsqueda que no filtra spoilers.

## Criterios de aceptación

- [x] Con el modo encendido y una partida vacía, ningún nombre bloqueado con `spoilerTier` mayor que el alcanzado aparece en Bosses, Mapa, Progreso ni en el aviso (tampoco en atributos `aria-label` o `title`).
- [x] Con el modo apagado no cambia nada respecto a antes.
- [x] `npm run check` y `npm run build` en verde.
