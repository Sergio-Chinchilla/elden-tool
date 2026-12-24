# TAREA-022 · Datos de Liurnia en adelante

Estado: hecha (2026-12-24)
Depende de: TAREA-004 (mismas reglas), TAREA-011

## Objetivo

Todo el juego base tiene datos de progresión: bosses, requisitos de zona, eventos, objetos clave y misiones.

## Reglas

Las de TAREA-004 (ids, nombres, notas con palabras propias, `VERIFICAR` cuando no es seguro), con estos cambios:

- El nombre español de un boss es el de `data/generated/boss-markers.json`, que sale del juego. Todo boss con posición lleva su `marker`.
- Todos los requisitos obligatorios se dan ya por hechos al completar un nodo: no se repiten en `implies`.
- Fuente: eldenring.wiki.gg, página a página. Nunca Fextralife.

## Reparto

| Parte | Contenido |
| --- | --- |
| Bosses A | Liurnia, Caelid, Dragonbarrow y subsuelo |
| Bosses B | Altus, Gelmir, Leyndell, Cumbres, Campo Nevado, Árbol Hierático, Farum Azula y Capital Ceniza |
| Mundo | Eventos, objetos clave, `requires`/`lostIf` de las zonas y finales (TAREA-020) |
| Misiones A y B | Pasos que faltan de los NPC existentes y NPC nuevos |

## Criterios de aceptación

- [x] Cada boss del juego base de `boss-markers.json` está curado o figura en el informe con el motivo.
- [x] Todos los nodos se pueden alcanzar desde una partida vacía.
- [x] `tareas/TAREA-022-informe.md` lista lo marcado `VERIFICAR` y las páginas consultadas.
- [x] `npm run check` y `npm run build` en verde.
