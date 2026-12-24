import { SAVE_SCHEMA_VERSION } from "../model";

/**
 * Una función por versión: migrations[n] convierte un guardado de la versión n a la n + 1.
 * Al cargar un JSON antiguo se aplican en cadena. Nunca se cambian ids existentes.
 */
type Migration = (save: Record<string, unknown>) => Record<string, unknown>;

export const migrations: Record<number, Migration> = {
  // 1 → 2: la build tiene nombre y opción «a dos manos».
  1: (save) => ({
    ...save,
    schemaVersion: 2,
    build: { name: "", twoHanded: false, ...(save.build as Record<string, unknown> | undefined) },
  }),
  // 2 → 3: cada arma de la build puede llevar una ceniza de guerra.
  2: (save) => ({
    ...save,
    schemaVersion: 3,
    build: { ashes: {}, ...(save.build as Record<string, unknown> | undefined) },
  }),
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
