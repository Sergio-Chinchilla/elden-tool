# Tareas para Claude Code

Cada fichero `TAREA-NNN-<nombre>.md` describe un cambio **listo para implementar sin tomar decisiones de diseño**: qué ficheros tocar, qué escribir, cómo comprobarlo. Están pensadas para que las ejecute un modelo rápido (Sonnet) siguiéndolas al pie de la letra.

## Cómo lanzar una tarea

En Claude Code, dentro de la carpeta del proyecto:

```
Implementa la tarea tareas/TAREA-001-pie-autor-version.md siguiendo CLAUDE.md.
```

Opciones según cuánta revisión quieras:

| Opción | Cómo | Cuándo |
| --- | --- | --- |
| Directa | Sesión con Sonnet (`/model sonnet`) y el mensaje de arriba | Tareas pequeñas y muy cerradas |
| Con revisión | "Usa el agente `implementador` con tareas/TAREA-…md y después el agente `revisor`" | Lo normal |
| Completa | `/tarea tareas/TAREA-…md` (explorador → planificador → implementador → revisor) | Si la tarea toca mucho código o tienes dudas |

Al terminar, Claude Code debe dar la **explicación para principiantes** y la **traza del flujo** (regla de `CLAUDE.md`). No hace commit: lo revisas tú.

## Orden recomendado

| Tarea | Qué hace | Depende de |
| --- | --- | --- |
| TAREA-002 · Catálogo de armas | Importa 406 armas y 81 escudos (urgente) | — |
| TAREA-001 · Pie con autor y versión | Autor y versión en el pie | — |
| TAREA-003 · Imágenes del juego | Campo de imagen, aviso y retirada | 001 y 002 |
| TAREA-004 · Bosses y misiones de Necrolimbo | Datos de progresión de las primeras zonas (solo YAML) | — |
| TAREA-005 · Sección «Catàleg» | Página para listar y filtrar armas, escudos y catalizadores | 002 |
| TAREA-006 · Rediseño de «Armes» | Barra lateral de filtros con chips, tabla legible y tarjetas en el móvil | 005 |
| TAREA-007 · Importar hechizos | 84 hechizos y 129 encantamientos con requisitos, PF y familia | 006 |
| TAREA-008 · Tarjetas y ficha de hechizo | Componente de tarjeta, hechizos que potencia cada catalizador y ficha de hechizo | 007 |
| TAREA-009 · Etiquetas de builds en el editor | Buscador de los 700 objetos y etiquetas en el editor visual | — |
| TAREA-010 · Sección Bosses | Bosses por región y zona, requisitos en frases y casilla de derrotado | — |

La 004 no toca código y se puede lanzar en paralelo con las demás. La 009 y la 010 son independientes entre sí.

## Estados

Cambia la línea `Estado:` de cada tarea a mano: `pendiente` → `en curso` → `hecha` (con la fecha).

## Plantilla

```markdown
# TAREA-NNN · Título

Estado: pendiente
Depende de: (ninguna | TAREA-XXX)

## Objetivo
Una o dos frases: qué verá o tendrá el usuario cuando esté hecha.

## Contexto
Lo mínimo que hay que saber del proyecto para hacerla (ficheros y por qué).

## Fuera de alcance
Lo que NO hay que tocar.

## Pasos
1. `ruta/fichero` — qué cambiar exactamente, con el código cuando haga falta.

## Tests
Qué tests añadir o cambiar y qué deben comprobar.

## Criterios de aceptación
- [ ] Comprobables uno a uno, incluido `npm run check` y `npm run build` en verde.

## Explicación esperada
Puntos que la explicación final para el usuario debe cubrir.
```
