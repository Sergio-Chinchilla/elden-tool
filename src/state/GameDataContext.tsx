import { createContext, useContext } from "react";
import type { GameData } from "../data/load";

export const GameDataContext = createContext<GameData | null>(null);

export function useGameData(): GameData {
  const data = useContext(GameDataContext);
  if (!data) throw new Error("useGameData debe usarse dentro de <GameDataContext.Provider>");
  return data;
}
