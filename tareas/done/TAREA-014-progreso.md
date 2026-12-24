# TAREA-014 · Marcador de progreso y motor de progresión

Estado: hecha (2026-12-24)
Depende de: TAREA-012 (cambia cómo el mapa lee los bosses derrotados).

## Objetivo

La sección **Progreso** (`/#/progress`) deja de estar «En construcción»:

- **Marcar** zonas, bosses, eventos, objetos clave, coleccionables y pasos de misión, con un contador por tipo.
- **Deducciones**: al marcar la Gran Runa de Godrick se dan por hechos Godrick, el castillo, Margit y Colina Tormentosa. Aparecen como «Deducido», con el motivo.
- **Estado de cada cosa**: hecho, disponible, bloqueado (con lo que falta) o perdido (con lo que lo provocó). Se puede filtrar por estado.
- **Misiones por NPC**, con su estado (vivo, hostil, muerto…). Si un NPC muere, sus pasos pendientes se pierden.
- **Nivel y atributos** del personaje.
- **Modo sin spoilers**: lo bloqueado de un nivel de spoiler superior al alcanzado sale como «???».

## Contexto

- El motor (`src/engine/index.ts`) es código puro. Aplica `DOCUMENTATION.md` §4 con un añadido: completar un nodo también da por alcanzada su zona.
- La partida solo guarda lo que marca el usuario. Lo deducido se recalcula siempre, así que **no cambia el formato guardado**.
- Una casilla deducida está desactivada: para quitarla hay que desmarcar aquello de lo que se deduce.
- El estado de los NPC se calcula en dos pasos para que dos misiones que dependen una de otra no formen un bucle.
- Bosses y Mapa pasan a usar el mismo cálculo (`useProgress`), así que también muestran lo deducido.

## Fuera de alcance

- Ruta sugerida, «Se pierden» y finales: TAREA-017 y TAREA-020.
- Un paso cuyo requisito se ha perdido sigue saliendo «Bloqueado», no «Perdido».
- Añadir datos. Hoy hay 26 zonas (casi todas sin requisitos), 32 bosses, 2 eventos, 3 objetos clave, 39 pasos y ningún coleccionable, así que muchas zonas saldrán «Disponible» desde el principio. Es correcto con los datos actuales.

## Cómo aplicarla

El código de referencia está en `tareas/referencia/TAREA-014.patch` y ya está probado (ver «Estado de la prueba»). No lo reescribas a mano: aplícalo, revísalo y complétalo con los pasos que no van en el parche.

```bash
git apply --check tareas/referencia/TAREA-014.patch   # no debe decir nada
git apply tareas/referencia/TAREA-014.patch
```

Si `--check` falla, el código ha cambiado desde el commit `b736946`: usa `git apply --3way`, resuelve el conflicto respetando lo que haya en `main` y explícalo. Si no se puede sin rediseñar, para y avisa.

## Pasos

1. **Aplicar el parche.** Contiene:
   - `src/engine/index.ts`: `computeProgress`, `closeImplications`, `conditionHolds`, `doneIds`, `reachedTier`, `isSpoiler`
   - `src/progress/groups.ts`: agrupar y contar
   - `src/hooks/useProgress.ts`, `src/hooks/useNameOf.ts`
   - `src/components/progress/NodeRow.tsx`, `PlayerPanel.tsx`, `src/pages/ProgressPage.tsx`
   - `src/pages/BossesPage.tsx` y `MapPage.tsx`: usan `useProgress`
   - textos, estilos y `tests/engine.test.ts`
2. **Probar en el navegador** y revisar el diseño con las skills de `CLAUDE.md`.

## Criterios de aceptación

- [ ] Marcar la Gran Runa de Godrick deduce Godrick, el castillo, Margit y Colina Tormentosa; al desmarcarla desaparecen las cuatro.
- [ ] Poner a Irina como muerta marca sus pasos pendientes como «Perdido».
- [ ] Un boss deducido sale derrotado también en Bosses y en el Mapa.
- [ ] Con el modo sin spoilers activo hay nodos «???» y al desactivarlo aparecen sus nombres.
- [ ] El progreso sobrevive a recargar y a exportar e importar.
- [ ] `npm run check` (141 tests) y `npm run build` en verde; sin desplazamiento horizontal a 390 px.

## Estado de la prueba

Probada en escritorio y a 390 px con una partida que tenía la Gran Runa marcada y a Irina muerta. El modo sin spoilers solo está probado con tests.

## Explicación esperada

- Qué es el «cierre de implicaciones», siguiendo paso a paso el ejemplo de la Gran Runa.
- Traza de marcar una casilla: `NodeRow` → `toggle` → `SaveContext` → `computeProgress` → pantalla.
- Qué hace `useMemo` y por qué se usa aquí.
