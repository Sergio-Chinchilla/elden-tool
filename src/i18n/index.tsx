import { createContext, useContext, type ReactNode } from "react";
import es from "../../data/i18n/es.json";
import en from "../../data/i18n/en.json";
import type { Language, Localized } from "../model";

export type MessageKey = keyof typeof es;

// Si falta una clave en inglés, el compilador lo marca aquí.
const messages: Record<Language, Record<MessageKey, string>> = { es, en };

export function translate(
  language: Language,
  key: MessageKey,
  params: Record<string, string | number> = {},
): string {
  const template = messages[language][key] ?? messages.es[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

export interface I18n {
  language: Language;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
  /** Nombre de un registro del catálogo en el idioma actual. */
  l: (text: Localized) => string;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ language, children }: { language: Language; children: ReactNode }) {
  const value: I18n = {
    language,
    t: (key, params) => translate(language, key, params),
    l: (text) => text[language],
  };
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n debe usarse dentro de <I18nProvider>");
  return ctx;
}
