/** Si un final está bloqueado y por qué. Lo usan «Finals» y el aviso de marcar. */
import type { Condition, Ending } from "../model";
import { conditionHolds, type Facts, type Progress } from ".";

export interface EndingBlock {
  /** La parte de `blockedIf` que se cumple. */
  because?: Condition;
  /** Pasos del final que ya no se pueden hacer. */
  lost: string[];
}

/** undefined si el final todavía es posible. */
export function endingBlock(ending: Ending, progress: Progress, facts: Facts): EndingBlock | undefined {
  const lost = ending.steps.filter((id) => progress.nodes.get(id)?.status === "lost");
  const { mode, conditions } = ending.blockedIf;
  const blocked = conditionHolds(ending.blockedIf, facts);
  if (!blocked && lost.length === 0) return undefined;
  if (!blocked) return { lost };
  // En un «basta con una» solo se enseñan las que se cumplen.
  const holding =
    mode === "all" ? conditions : conditions.filter((c) => conditionHolds({ mode, conditions: [c] }, facts));
  return { because: { mode, conditions: holding }, lost };
}
