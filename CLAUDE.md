# Elden Tool

Guía web de Elden Ring (progreso, ruta, bosses, finales, builds). Descripción funcional en `README.md`; arquitectura, modelo de datos y motor en `DOCUMENTATION.md`. Léelos antes de cambiar algo que no conozcas.

## Comandos

```bash
npm run dev            # genera public/data y arranca Vite
npm run data:validate  # esquemas + integridad referencial + ciclos
npm run data:schemas   # regenera data/schemas desde los esquemas Zod
npm run cms:config     # regenera public/admin/config.yml (editor visual)
npm run data:locations # importa gracias, bosses y ubicaciones de objetos
npm run data:tiles     # descarga las casillas del mapa (una vez)
npm run data:build     # compila data/ → public/data
npm run check          # lint + typecheck + data:validate + tests (debe quedar en verde)
npm run test:e2e       # tests en el navegador (la CI los ejecuta aparte)
npm run format         # Prettier
```

## Mapa

- `src/model/` — esquemas Zod: **única fuente de verdad** del modelo. `integrity.ts` sustituye a las claves foráneas.
- `src/engine/` — motor de progresión: deducciones, estados y motivos. Funciones puras, sin React.
- `src/builds/` — calculadora de builds y compartir por URL. Funciones puras, sin React.
- `src/map/` — puntos, filtros e instrucciones del mapa (puro) y piezas de Leaflet (`leaflet.ts`).
- `src/storage/` — partida guardada, localStorage, export/import, migraciones.
- `src/data/load.ts` — descarga `public/data` (manifest con hash + una colección por fichero).
- `src/state/`, `src/pages/`, `src/components/`, `src/i18n/` — interfaz React. `src/sections.ts` es la lista única de secciones (menú, rutas y portada).
- `data/curated/*.yaml` — datos escritos a mano (CC BY-SA 4.0). Primera línea: referencia a su JSON Schema.
- `data/generated/*.json` — salida de import-catalog, import-locations e import-map-tiles. No se edita a mano.
- `data/schemas/` — JSON Schema generados. No se editan a mano.
- `docs/como-funciona.md` — explicación del código para principiantes, con trazas.
- `docs/guia-colaborador.md` — guía del editor para colaboradores (pensada para pasarla a un chatbot).
- `docs/modelo-de-datos.drawio` — esquema visual del modelo (un solo diagrama). Actualízalo si cambias `src/model`.
- `data/i18n/{ca,es,en}.json` — textos de la interfaz. Catalán por defecto; `ca.json` es la referencia de claves.
- `scripts/` — import-catalog, build-data, validate-data, export-schemas, build-cms-config.
- `public/admin/` — editor visual (Sveltia CMS). `config.yml` es generado. Guía: `docs/editor-visual.md`.
- `public/data/` — generado, ignorado por git.

## Reglas

- **Ids**: kebab-case en inglés, únicos en todo el proyecto, nunca se renombran ni se reutilizan (las partidas guardadas los referencian).
- Si cambias `src/model`, ejecuta `npm run data:schemas` y `npm run cms:config`, y añade el campo nuevo al editor en `scripts/build-cms-config.ts` (la CI falla si `data/schemas` o `public/admin/config.yml` no están al día).
- Si cambias el formato de la partida guardada, sube `SAVE_SCHEMA_VERSION` y añade la migración en `src/storage/migrations.ts`.
- Todo texto visible va en `data/i18n/ca.json`, `es.json` y `en.json` (el compilador y un test avisan si falta una clave). Los nombres del juego usan la traducción oficial en `es` y `en`; `ca` es opcional y, si falta, se muestra el español (el juego no tiene traducción oficial al catalán).
- Condiciones: siempre `{ mode, conditions: [...] }` con comprobaciones tipadas (`type: boss | zone | event | item | quest-step | npc | count | level | group`); ver DOCUMENTATION §3.1. Los requisitos obligatorios (modo `all`, también en subgrupos `all`; o `any` con un solo elemento) ya se dan por hechos al completar el nodo: no los repitas en `implies`.
- Etiquetas `progress` solo en nodos de progresión; `mechanic`/`theme`/`type`/`stat` solo en el catálogo.
- No inventes datos del juego. Si un dato no es seguro, márcalo para verificar. Fuentes: Elden Ring Weapon Calculator (datos generados), los textos y parámetros del juego que cita `scripts/import-catalog.ts`, y eldenring.wiki.gg (redactado con palabras propias). Nunca Fextralife.
- Imágenes del juego: solo en `public/media/game/` y siempre detrás de `GAME_IMAGES_ENABLED` (`src/media.ts`), para poder retirarlas de golpe (LICENSE-IMAGES.md). Sin música. Vídeos enlazados, no incrustados.
- TypeScript estricto (`noUncheckedIndexedAccess`); localStorage siempre en `try/catch`.
- Interfaz mobile first y accesible (contraste AA, teclado, `aria-live` para mensajes).
- **Comprobar en el navegador**: todo cambio visible se prueba con la skill `playwright-cli` contra `npm run dev` (flujo principal, móvil a 390 px y escritorio, consola sin errores) antes de darlo por terminado.
- **Revisar el diseño**: todo cambio de interfaz se revisa con las skills de diseño (`taste-skill:design-taste-frontend`, y `design:design-critique` o `design:accessibility-review` según el caso), respetando el tema y las reglas de este fichero (textos en i18n).

## Grafo del código (graphify)

- Antes de explorar el código, consulta el grafo de `graphify-out/`: `graphify query "<pregunta>"`, `graphify def|callers|callees <nombre>` o `graphify outline <fichero>`. Después, lee solo las líneas que señale. Si no existe, genéralo.
- Después de cambiar código, regenéralo: `GRAPHIFY_BACKEND=none graphify update .` (en local, sin coste de API). `graphify-out/` no se sube a git.

## Explicaciones para el usuario

El usuario sabe programar, pero no conoce TypeScript, React ni Vite. **Cada vez que se genere o edite código**, la respuesta final debe incluir:

1. **Explicación para principiantes**: qué hace cada fichero tocado y por qué, sin dar por sabida la sintaxis de TypeScript/React. Si aparece algo propio del lenguaje o del framework (tipos, `z.infer`, `useState`, `useEffect`, JSX, `import type`…), explicarlo en una frase la primera vez.
2. **Traza del flujo**: el recorrido del código paso a paso, en orden de ejecución (qué se llama primero, qué recibe, qué devuelve y quién lo usa después), con rutas `fichero:línea`, para que el usuario pueda seguirlo y comprobar que le cuadra.

Los esquemas en draw.io van en un único diagrama dentro de un solo fichero.

## Tareas

Las tareas de implementación están en `tareas/TAREA-NNN-*.md` (formato en `tareas/README.md`). Están especificadas para seguirlas al pie de la letra: no rediseñes; si un paso no encaja con el código real, para y explícalo. Al terminar, muévela a `tareas/done/` y marca `Estado: hecha (fecha)`.

## Equipo de agentes

`/tarea <descripción>` ejecuta una tarea completa: `explorador` (Haiku) lee el proyecto → `planificador` (Opus) diseña el plan en `.claude/work/<slug>/plan.md` → `implementador` (Sonnet) lo aplica → `revisor` (Opus) lo revisa, con hasta 3 rondas de corrección. Definiciones en `.claude/agents/` y `.claude/commands/tarea.md`.
