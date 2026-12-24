import { useMemo, useState, type ReactNode } from "react";
import { useNameOf } from "../hooks/useNameOf";
import { useProgress } from "../hooks/useProgress";
import { SpoilerContext, type Spoilers } from "../hooks/useSpoilers";
import { hiddenByName, hiddenIds } from "../progress/spoilers";
import { useGameData } from "./GameDataContext";
import { useSave } from "./SaveContext";

export function SpoilerProvider({ children }: { children: ReactNode }) {
  const { nodes, npcs } = useGameData();
  const { save } = useSave();
  const { progress } = useProgress();
  const nameOf = useNameOf();
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(new Set<string>());
  const enabled = save.settings.spoilerMode;
  const hidden = useMemo(
    () => hiddenIds(nodes, npcs, progress, revealed, enabled),
    [nodes, npcs, progress, revealed, enabled],
  );
  const value = useMemo<Spoilers>(
    () => ({
      isHidden: (id) => hidden.has(id),
      nameOf: (id) => (hidden.has(id) ? "???" : nameOf(id)),
      hiddenByName: (name) => hiddenByName(name, [...nodes, ...npcs], hidden),
      reveal: (...ids) => setRevealed((before) => new Set([...before, ...ids])),
    }),
    [hidden, nameOf, nodes, npcs],
  );
  return <SpoilerContext.Provider value={value}>{children}</SpoilerContext.Provider>;
}
