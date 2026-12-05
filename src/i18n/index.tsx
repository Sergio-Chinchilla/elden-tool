import { createContext, useContext, useEffect, type ReactNode } from "react";
import type { ItemName, Language, Localized } from "../model";
import { localize, localizeName, translate, type MessageKey } from "./translate";

export { localize, localizeName, translate, type MessageKey };

export interface I18n {
  language: Language;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
  /** Nombre de un registro del catálogo en el idioma actual. */
  l: (text: Localized) => string;
  /** Nombre de un objeto del catálogo (si falta la traducción, en inglés). */
  n: (name: ItemName) => string;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ language, children }: { language: Language; children: ReactNode }) {
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const value: I18n = {
    language,
    t: (key, params) => translate(language, key, params),
    l: (text) => localize(text, language),
    n: (name) => localizeName(name, language),
  };
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n debe usarse dentro de <I18nProvider>");
  return ctx;
}
