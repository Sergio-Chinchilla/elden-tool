# Elden Tool

Guía web de Elden Ring (progreso, ruta, bosses, finales, builds). Descripción funcional en `README.md`; arquitectura, modelo de datos y motor en `DOCUMENTATION.md`. Léelos antes de cambiar algo que no conozcas.

## Comandos

```bash
npm run dev            # genera public/data y arranca Vite
npm run data:validate  # esquemas + integridad referencial + ciclos
npm run data:schemas   # regenera data/schemas desde los esquemas Zod
npm run data:build     # compila data/ → public/data
npm run check          # lint + typecheck + data:validate + tests (debe quedar en verde)
npm run format         # Prettier
```

## Mapa

- `src/model/` — esquemas Zod: **única fuente de verdad** del modelo. `integrity.ts` sustituye a las claves foráneas.
- `src/engine/` — motor de progresión (fase 1). Funciones puras, sin React.
- `src/builds/` — calculadora de builds (fase 4). Funciones puras, sin React.
- `src/storage/` — partida guardada, localStorage, export/import, migraciones.
- `src/data/load.ts` — descarga `public/data` (manifest con hash + una colección por fichero).
- `src/state/`, `src/pages/`, `src/components/`, `src/i18n/` — interfaz React.
- `data/curated/*.yaml` — datos escritos a mano (CC BY-SA 4.0). Primera línea: referencia a su JSON Schema.
- `data/generated/*.json` — salida normalizada de erdb. No se edita a mano.
- `data/schemas/` — JSON Schema generados. No se editan a mano.
- `data/i18n/{ca,es,en}.json` — textos de la interfaz. Catalán por defecto; `ca.json` es la referencia de claves.
- `scripts/` — import-erdb, build-data, validate-data, export-schemas.
- `public/data/` — generado, ignorado por git.

## Reglas

- **Ids**: kebab-case en inglés, únicos en todo el proyecto, nunca se renombran ni se reutilizan (las partidas guardadas los referencian).
- Si cambias `src/model`, ejecuta `npm run data:schemas` (la CI falla si `data/schemas` no está al día).
- Si cambias el formato de la partida guardada, sube `SAVE_SCHEMA_VERSION` y añade la migración en `src/storage/migrations.ts`.
- Todo texto visible va en `data/i18n/ca.json`, `es.json` y `en.json` (el compilador y un test avisan si falta una clave). Los nombres del juego usan la traducción oficial en `es` y `en`; `ca` es opcional y, si falta, se muestra el español (el juego no tiene traducción oficial al catalán).
- Un `requires` simple (un solo id) ya se da por hecho al completar el nodo; no lo repitas en `implies` (la validación detecta el ciclo).
- Etiquetas `progress` solo en nodos de progresión; `mechanic`/`theme`/`type`/`stat` solo en el catálogo.
- No inventes datos del juego. Si un dato no es seguro, márcalo para verificar. Fuentes: erdb y eldenring.wiki.gg (redactado con palabras propias). Nunca Fextralife.
- Sin imágenes, iconos, mapas ni música del juego. Vídeos enlazados, no incrustados.
- TypeScript estricto (`noUncheckedIndexedAccess`); localStorage siempre en `try/catch`.
- Interfaz mobile first y accesible (contraste AA, teclado, `aria-live` para mensajes).

## Equipo de agentes

`/tarea <descripción>` ejecuta una tarea completa: `explorador` (Haiku) lee el proyecto → `planificador` (Opus) diseña el plan en `.claude/work/<slug>/plan.md` → `implementador` (Sonnet) lo aplica → `revisor` (Opus) lo revisa, con hasta 3 rondas de corrección. Definiciones en `.claude/agents/` y `.claude/commands/tarea.md`.
