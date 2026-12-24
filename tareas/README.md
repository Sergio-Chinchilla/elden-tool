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
| TAREA-011 · Importar ubicaciones | Gracias, bosses, sitio de cada objeto y casillas del mapa | — |
| TAREA-012 · Mapa interactivo | Sección Mapa con capas, filtros y buscador | 011 |
| TAREA-013 · Dónde está cada arma | Fragmento de mapa con la gracia más cercana e instrucciones | 012 |
| TAREA-014 · Progreso | Marcador de progreso y motor de deducciones | 012 |
| TAREA-015 · Constructor de builds | Buscador por etiquetas, atributos mínimos, clase y enlace | 014 |
| TAREA-016 · Nombres y documentación | Nombres oficiales en español y README al día | 015 |
| TAREA-025 · Estética de menú del juego | Tarjetas, tablas, casillas y fichas con el aspecto de los menús de Elden Ring | 016 |
| TAREA-026 · Ver las fotos del juego | Fotos en fichas, tarjetas y Bosses, con el aro si no hay | 003 y 025 |
| TAREA-027 · Avisos de requisitos y navegación | Avisos al marcar, secciones plegables y menú quieto | 014 y 025 |

Las tareas 001 a 016 y 025 a 027 están hechas (en `done/`).

## Código de referencia

Desde la 011, el código va en `referencia/TAREA-NNN.patch`, ya probado, en lugar de copiado en el `.md`. Claude Code lo aplica con `git apply`, lo revisa y completa los pasos que no van en el parche. Cuando una tarea pase a `done/`, su parche se puede borrar.

## Pendiente de especificar

Funciones del README que todavía no tienen tarea escrita, en el orden propuesto:

| Tarea | Qué falta | Qué la frena |
| --- | --- | --- |
| TAREA-017 · Ruta y «Se pierden» | Las dos secciones siguen «En construcción» | Nada en el código: el motor llega con la 014. Lucirá más con datos |
| TAREA-018 · Sin spoilers en toda la web | Solo funcionará en Progreso; en Bosses y Mapa se ven todos los nombres | 014 |
| TAREA-019 · Cenizas de guerra | El README las promete en el catálogo y no están importadas | — |
| TAREA-020 · Guía de finales | `endings.yaml` está vacío y la sección, sin hacer | Datos de misiones |
| TAREA-021 · Semillas Doradas y Lágrimas Sagradas | `collectibles.yaml` está vacío | Probar si salen de la misma fuente que la 011 |
| TAREA-022 · Datos de Liurnia en adelante | Solo hay bosses y misiones de Necrolimbo, Península del Llanto y Velo Tormentoso | Trabajo de datos, por regiones, como la 004 |
| TAREA-023 · Filtros de Bosses | Faltan región, nivel y accesible / bloqueado / perdido | 014 |
| TAREA-024 · Tests en el navegador | La documentación habla de Playwright, pero no está instalado | — |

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
