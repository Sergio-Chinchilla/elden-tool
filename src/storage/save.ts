import { DEFAULT_LANGUAGE, SAVE_SCHEMA_VERSION, SaveFileSchema, type SaveFile } from "../model";
import { migrate } from "./migrations";

export const STORAGE_KEY = "elden-tool:save:v1";

export function createEmptySave(dataVersion: string): SaveFile {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    app: "elden-tool",
    dataVersion,
    updatedAt: new Date().toISOString(),
    player: { name: "Mi partida", level: 1, stats: {} },
    completed: [],
    npcStates: {},
    build: { name: "", items: [], affinities: {}, ashes: {}, twoHanded: false },
    settings: { spoilerMode: true, language: DEFAULT_LANGUAGE },
  };
}

export type ParseResult = { ok: true; save: SaveFile; discardedIds: string[] } | { ok: false; error: string };

/**
 * Valida un guardado (de localStorage o importado), aplicando migraciones.
 * Si se pasa `knownIds`, descarta los ids que ya no existen y los devuelve para avisar.
 */
export function parseSave(raw: unknown, knownIds?: ReadonlySet<string>): ParseResult {
  const result = SaveFileSchema.safeParse(migrate(raw));
  if (!result.success) return { ok: false, error: result.error.message };

  const save = result.data;
  if (!knownIds) return { ok: true, save, discardedIds: [] };

  const discarded = new Set<string>();
  const keep = (id: string) => {
    if (knownIds.has(id)) return true;
    discarded.add(id);
    return false;
  };
  const cleaned: SaveFile = {
    ...save,
    completed: save.completed.filter(keep),
    npcStates: Object.fromEntries(Object.entries(save.npcStates).filter(([id]) => keep(id))),
    targetEnding: save.targetEnding && keep(save.targetEnding) ? save.targetEnding : undefined,
    build: {
      ...save.build,
      items: save.build.items.filter(keep),
      affinities: Object.fromEntries(Object.entries(save.build.affinities).filter(([id]) => keep(id))),
      ashes: Object.fromEntries(
        Object.entries(save.build.ashes).filter(([weapon, ash]) => keep(weapon) && keep(ash)),
      ),
    },
  };
  return { ok: true, save: cleaned, discardedIds: [...discarded] };
}

/** Todas las lecturas y escrituras van en try/catch: sin almacenamiento la web sigue funcionando. */
export function loadFromStorage(): unknown {
  try {
    const text = globalThis.localStorage?.getItem(STORAGE_KEY);
    return text ? (JSON.parse(text) as unknown) : null;
  } catch {
    return null;
  }
}

/** Devuelve false si el navegador no permite guardar (modo privado, cuota llena…). */
export function saveToStorage(save: SaveFile): boolean {
  try {
    globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function exportFileName(date = new Date()): string {
  return `elden-tool-${date.toISOString().slice(0, 10)}.json`;
}
