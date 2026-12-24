/**
 * Los avisos «VERIFICAR …» de data/curated son para quien edita los datos, no para quien lee la web.
 * Siempre van al final del texto, así que al compilar se corta desde esa palabra.
 */

/** Campos de texto traducido donde puede haber avisos. */
const TEXT_FIELDS = new Set(["notes", "description"]);
const MARK = "VERIFICAR";

/** Recorta cada idioma; devuelve undefined si el español o el inglés (obligatorios) quedan vacíos. */
function stripText(text: Record<string, unknown>): Record<string, unknown> | undefined {
  const result: Record<string, unknown> = {};
  for (const [language, value] of Object.entries(text)) {
    if (typeof value !== "string" || !value.includes(MARK)) {
      result[language] = value;
      continue;
    }
    const kept = value.slice(0, value.indexOf(MARK)).trimEnd();
    if (kept) result[language] = kept;
    else if (language === "es" || language === "en") return undefined;
  }
  return result;
}

/** Copia de los datos sin los avisos para el editor. No modifica lo que recibe. */
export function stripEditorNotes(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripEditorNotes);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).flatMap(([key, field]) => {
      if (TEXT_FIELDS.has(key) && field !== null && typeof field === "object" && !Array.isArray(field)) {
        const text = stripText(field as Record<string, unknown>);
        if (text) return [[key, text]];
        // `notes` es opcional; `description` es obligatoria en el esquema: sin ella la web no cargaría.
        return key === "notes" ? [] : [[key, field]];
      }
      return [[key, stripEditorNotes(field)]];
    }),
  );
}
