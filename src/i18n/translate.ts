import ca from "../../data/i18n/ca.json";
import es from "../../data/i18n/es.json";
import en from "../../data/i18n/en.json";
import { DEFAULT_LANGUAGE, type ItemName, type Language, type Localized } from "../model";

/** ca.json es la referencia: si falta una clave en otro idioma, el compilador lo marca aquí. */
export type MessageKey = keyof typeof ca;

const messages: Record<Language, Record<MessageKey, string>> = { ca, es, en };

export function translate(
  language: Language,
  key: MessageKey,
  params: Record<string, string | number> = {},
): string {
  const template = messages[language][key] ?? messages[DEFAULT_LANGUAGE][key] ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

/**
 * Nombre de un registro del juego en el idioma pedido.
 * El juego no tiene traducción oficial al catalán: sin `ca`, se usa el nombre oficial en español.
 */
export function localize(text: Localized, language: Language): string {
  if (language === "ca") return text.ca ?? text.es;
  return text[language];
}

/** Nombre de un objeto del catálogo: idioma pedido → español → inglés. */
export function localizeName(name: ItemName, language: Language): string {
  if (language === "en") return name.en;
  if (language === "ca") return name.ca ?? name.es ?? name.en;
  return name.es ?? name.en;
}
