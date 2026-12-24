import { useMemo } from "react";
import { localize, useI18n } from "../i18n";
import type { Localized } from "../model";
import type { NameOf } from "../progress/describe";
import { useGameData } from "../state/GameDataContext";

/** Nombre de cualquier registro por su id, en el idioma actual (para las frases de condiciones). */
export function useNameOf(): NameOf {
  const { language } = useI18n();
  const { nodes, npcs, tags, endings } = useGameData();
  return useMemo(() => {
    const names = new Map<string, Localized>();
    for (const x of [...nodes, ...npcs, ...tags, ...endings]) names.set(x.id, x.name);
    return (id) => {
      const name = names.get(id);
      return name ? localize(name, language) : id;
    };
  }, [nodes, npcs, tags, endings, language]);
}
