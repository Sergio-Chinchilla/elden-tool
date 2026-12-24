import { useMemo, useState, type ReactNode } from "react";
import { useNameOf } from "../hooks/useNameOf";
import { useProgress } from "../hooks/useProgress";
import { SpoilerContext, type Spoilers } from "../hooks/useSpoilers";
import { hiddenByName, hiddenIds } from "../progress/spoilers";
import { useGameData } from "./GameDataContext";
import { useSave } from "./SaveContext";

export function SpoilerProvider({ children }: { children: ReactNode }) {
  const { nodes, npcs, endings } = useGameData();
  const { save } = useSave();
  const { progress } = useProgress();
  const nameOf = useNameOf();
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(new Set<string>());
  const enabled = save.settings.spoilerMode;
  const { targetEnding } = save;
  const hidden = useMemo(() => {
    // El final elegido ya se conoce: no se vuelve a ocultar al recargar.
    const shown = targetEnding ? new Set([...revealed, targetEnding]) : revealed;
    return hiddenIds(nodes, npcs, progress, shown, enabled, endings);
  }, [nodes, npcs, progress, revealed, enabled, endings, targetEnding]);
  const value = useMemo<Spoilers>(
    () => ({
      isHidden: (id) => hidden.has(id),
      nameOf: (id) => (hidden.has(id) ? "???" : nameOf(id)),
      hiddenByName: (name) => hiddenByName(name, [...nodes, ...npcs], hidden),
      countOf: (tag) =>
        nodes.filter((n) => n.tags?.includes(tag) && progress.nodes.get(n.id)?.status === "completed").length,
      reveal: (...ids) => setRevealed((before) => new Set([...before, ...ids])),
    }),
    [hidden, nameOf, nodes, npcs, progress],
  );
  return <SpoilerContext.Provider value={value}>{children}</SpoilerContext.Provider>;
}
