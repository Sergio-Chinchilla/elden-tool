import { useMemo } from "react";
import { computeProgress, doneIds, reachedTier } from "../engine";
import type { NpcState } from "../model";
import { useGameData } from "../state/GameDataContext";
import { useSave } from "../state/SaveContext";

/** Progreso calculado de la partida actual y las acciones para cambiarlo. */
export function useProgress() {
  const { nodes, npcs } = useGameData();
  const { save, update } = useSave();
  const { completed, npcStates } = save;
  const { level } = save.player;

  const progress = useMemo(
    () => computeProgress(nodes, npcs, { completed, npcStates, level }),
    [nodes, npcs, completed, npcStates, level],
  );
  const tier = useMemo(() => reachedTier(nodes, progress), [nodes, progress]);

  /** Todo lo completado, también lo deducido. */
  const done = useMemo(() => doneIds(progress), [progress]);

  /** Marca o desmarca un nodo. Solo se guarda lo que marca el usuario; lo deducido se recalcula. */
  const toggle = (id: string, isDone: boolean) =>
    update((s) => ({
      ...s,
      completed: isDone ? [...new Set([...s.completed, id])] : s.completed.filter((c) => c !== id),
    }));

  const setNpcState = (id: string, state: NpcState) =>
    update((s) => {
      const next = { ...s.npcStates };
      if (state === "alive") delete next[id];
      else next[id] = state;
      return { ...s, npcStates: next };
    });

  return { progress, done, tier, toggle, setNpcState };
}
