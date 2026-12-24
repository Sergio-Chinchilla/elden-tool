import { createContext, useContext } from "react";

export interface Spoilers {
  /** true si el nombre de este nodo o NPC no se enseña. */
  isHidden: (id: string) => boolean;
  /** Nombre por id en el idioma actual, o «???» si está oculto. */
  nameOf: (id: string) => string;
  /** Para nombres sueltos de los datos del mapa: id del registro oculto que se llama así, si lo hay. */
  hiddenByName: (englishName: string) => string | undefined;
  /** Cuántos nodos completados tienen esa etiqueta (para «2 Grandes Runas»). */
  countOf: (tag: string) => number;
  /** Enseña esos nombres hasta que se recargue la web (no se guarda en la partida). */
  reveal: (...ids: string[]) => void;
}

/** Lo rellena SpoilerProvider (src/state/SpoilerContext.tsx). */
export const SpoilerContext = createContext<Spoilers | null>(null);

export function useSpoilers(): Spoilers {
  const value = useContext(SpoilerContext);
  if (!value) throw new Error("useSpoilers fuera de SpoilerProvider");
  return value;
}
