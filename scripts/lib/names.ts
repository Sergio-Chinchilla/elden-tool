/**
 * Nombres oficiales en español de armas y escudos, sacados de los textos del juego
 * (WeaponName.fmg en inglés y en español, mismos ids numéricos).
 * Función pura: no lee ni escribe ficheros, para poder testearla.
 */
import type { GeneratedItem } from "../../src/model";

/** Una tabla de textos del juego: id numérico → texto (null si está vacío). */
export type Fmg = Record<string, string | null>;

/**
 * Añade `name.es` a cada objeto cuyo nombre en inglés aparece en la tabla inglesa.
 * Un mismo nombre puede repetirse con varios ids (variantes por afinidad): se usa el id más bajo,
 * que es el arma base. Devuelve cuántos objetos han recibido nombre.
 */
export function addSpanishNames(items: GeneratedItem[], en: Fmg, es: Fmg): number {
  const idByName = new Map<string, string>();
  // Object.entries recorre las claves numéricas de menor a mayor.
  for (const [id, name] of Object.entries(en)) {
    if (name && !idByName.has(name)) idByName.set(name, id);
  }
  let count = 0;
  for (const item of items) {
    const id = idByName.get(item.name.en);
    const spanish = id ? es[id]?.trim() : undefined;
    if (spanish) {
      item.name.es = spanish;
      count++;
    }
  }
  return count;
}
