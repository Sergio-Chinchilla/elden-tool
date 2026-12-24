import { createContext, useContext, useState, type ReactNode } from "react";
import { RequirementsDialog } from "../components/progress/RequirementsDialog";
import { planMark } from "../engine/mark";
import { useProgress } from "../hooks/useProgress";
import { useGameData } from "./GameDataContext";
import { useSave } from "./SaveContext";

interface MarkValue {
  /** Marca o desmarca un nodo; si arrastra otros, pregunta antes. */
  requestToggle: (id: string, done: boolean) => void;
}

const MarkContext = createContext<MarkValue | null>(null);

export function MarkProvider({ children }: { children: ReactNode }) {
  const { nodes, npcs, endings } = useGameData();
  const { save, update } = useSave();
  const { toggle } = useProgress();
  // Lo que está pendiente de confirmar: el nodo y las opciones elegidas en el aviso.
  const [pending, setPending] = useState<{ id: string; chosen: string[] } | null>(null);
  const player = { completed: save.completed, npcStates: save.npcStates, level: save.player.level };
  const target = endings.find((e) => e.id === save.targetEnding);
  const plan = pending && planMark(pending.id, pending.chosen, nodes, npcs, player, target);

  const requestToggle = (id: string, done: boolean) => {
    if (done && planMark(id, [], nodes, npcs, player, target).needsConfirm) setPending({ id, chosen: [] });
    else toggle(id, done);
  };

  const accept = () => {
    if (!plan) return;
    update((s) => ({ ...s, completed: [...new Set([...s.completed, ...plan.mark])] }));
    setPending(null);
  };

  return (
    <MarkContext.Provider value={{ requestToggle }}>
      {children}
      <RequirementsDialog
        id={pending?.id}
        plan={plan}
        ending={target?.id}
        chosen={pending?.chosen ?? []}
        onChoose={(chosen) => setPending((p) => p && { ...p, chosen })}
        onAccept={accept}
        onCancel={() => setPending(null)}
      />
    </MarkContext.Provider>
  );
}

export function useMark(): MarkValue {
  const value = useContext(MarkContext);
  if (!value) throw new Error("useMark fuera de MarkProvider");
  return value;
}
