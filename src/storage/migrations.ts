import { SAVE_SCHEMA_VERSION } from "../model";

/**
 * Una función por versión: migrations[n] convierte un guardado de la versión n a la n + 1.
 * Al cargar un JSON antiguo se aplican en cadena. Nunca se cambian ids existentes.
 */
type Migration = (save: Record<string, unknown>) => Record<string, unknown>;

export const migrations: Record<number, Migration> = {
  // 1: (save) => ({ ...save, schemaVersion: 2, nuevoCampo: valorPorDefecto }),
};

export function migrate(raw: unknown): unknown {
  if (typeof raw !== "object" || raw === null) return raw;
  let save = raw as Record<string, unknown>;
  let version = typeof save.schemaVersion === "number" ? save.schemaVersion : NaN;
  while (version < SAVE_SCHEMA_VERSION) {
    const step = migrations[version];
    if (!step) break;
    save = step(save);
    version += 1;
  }
  return save;
}
