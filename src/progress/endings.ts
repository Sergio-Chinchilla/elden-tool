/** «Finals»: cómo va cada final y qué lo puede estropear. Funciones puras. */
import {
  closeImplications,
  computeProgress,
  conditionHolds,
  evaluate,
  type PlayerState,
  type Progress,
} from "../engine";
import { endingBlock, type EndingBlock } from "../engine/endings";
import type { AvoidRule, Condition, Ending, Npc, ProgressNode } from "../model";
import { findMissables, mergeLosses, target, triggers, when, type MergedLoss } from "./missables";

export interface EndingStatus {
  ending: Ending;
  state: "open" | "blocked" | "done";
  /** Pasos hechos y sin hacer, en el orden recomendado. */
  done: string[];
  pending: string[];
  /** Lo que se puede hacer ya para avanzar (como mucho 5). */
  next: NextStep[];
  block?: EndingBlock;
}

export const MAX_NEXT = 5;

export interface NextStep {
  /** Nodo disponible. */
  id: string;
  /** Paso del final que desbloquea, si no es él mismo un paso. */
  for?: string;
  /** true si es una vía entre varias: no hace falta hacerlas todas. */
  option?: boolean;
}

type Opener = Pick<NextStep, "id" | "option">;

/** Nodos disponibles que acercan a un nodo: él mismo, o lo que pide lo que le falta. */
function openers(
  id: string,
  nodes: readonly ProgressNode[],
  progress: Progress,
  seen: Set<string>,
): Opener[] {
  if (seen.has(id)) return [];
  seen.add(id);
  const result = progress.nodes.get(id);
  if (result?.status === "available") return [{ id }];
  if (result?.status !== "locked" || !result.because) return [];

  const follow = (next: string) => openers(next, nodes, progress, seen);
  const asOption = (opener: Opener): Opener => ({ ...opener, option: true });
  // En un «basta con una» las opciones que no llevan a nada no aportan nada.
  const from = (condition: Condition): Opener[] => {
    const ways = condition.conditions.map((check): Opener[] => {
      if (check.type === "group") return from(check);
      if (check.type === "count") {
        const tagged = nodes.filter((n) => n.tags?.includes(check.tag)).map((n) => n.id);
        const open = tagged.filter((x) => progress.nodes.get(x)?.status === "available");
        const found = open.length > 0 ? open.map((x) => ({ id: x })) : tagged.flatMap(follow);
        return found.length > check.gte ? found.map(asOption) : found;
      }
      const needed = target(check);
      return needed ? follow(needed) : [];
    });
    const several = condition.mode === "any" && ways.filter((w) => w.length > 0).length > 1;
    return several ? ways.flat().map(asOption) : ways.flat();
  };
  return from(result.because);
}

/** Recorre los pasos pendientes en orden y junta lo que se puede hacer ya para cada uno. */
export function nextSteps(
  ending: Ending,
  pending: readonly string[],
  nodes: readonly ProgressNode[],
  progress: Progress,
): NextStep[] {
  const found = new Map<string, NextStep>();
  for (const step of pending) {
    for (const opener of openers(step, nodes, progress, new Set()))
      if (!found.has(opener.id))
        found.set(opener.id, ending.steps.includes(opener.id) ? { id: opener.id } : { ...opener, for: step });
    if (found.size >= MAX_NEXT) break;
  }
  return [...found.values()].slice(0, MAX_NEXT);
}

export function endingStatuses(
  endings: readonly Ending[],
  nodes: readonly ProgressNode[],
  npcs: readonly Npc[],
  player: PlayerState,
  target?: string,
): EndingStatus[] {
  const progress = computeProgress(nodes, npcs, player);
  const { facts } = evaluate(nodes, npcs, player);
  const status = (id: string) => progress.nodes.get(id)?.status;
  // Los pasos que comparten todos (los bosses finales) no dicen qué final se ha hecho.
  const shared = new Set(endings[0]?.steps.filter((s) => endings.every((e) => e.steps.includes(s))));

  return endings.map((ending) => {
    const done = ending.steps.filter((id) => status(id) === "completed");
    const pending = ending.steps.filter((id) => status(id) !== "completed");
    const block = endingBlock(ending, progress, facts);
    const own = ending.steps.filter((id) => !shared.has(id));
    const finished =
      pending.length === 0 &&
      (ending.id === target || (own.length > 0 && own.every((id) => done.includes(id))));
    return {
      ending,
      state: block ? "blocked" : finished ? "done" : "open",
      done,
      pending,
      next: nextSteps(ending, pending, nodes, progress),
      ...(block ? { block } : {}),
    };
  });
}

export interface EndingRisks {
  /** Reglas `avoid` que ya se pueden incumplir. */
  avoid: AvoidRule[];
  /** Lo que puede hacer que se pierda un paso pendiente. */
  losses: MergedLoss[];
}

export function endingRisks(
  ending: Ending,
  nodes: readonly ProgressNode[],
  npcs: readonly Npc[],
  player: PlayerState,
): EndingRisks {
  const progress = computeProgress(nodes, npcs, player);
  const { facts } = evaluate(nodes, npcs, player);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const pending = new Set(ending.steps.filter((id) => progress.nodes.get(id)?.status !== "completed"));

  const avoid = ending.avoid.filter((rule) => {
    if (rule.before && progress.nodes.get(rule.before)?.status === "completed") return false;
    return triggers(rule.condition).some((checks) => {
      const holds = (c: (typeof checks)[number]) => conditionHolds({ mode: "all", conditions: [c] }, facts);
      // Aquí matar a un NPC cuenta como posible ya: es justo lo que hay que evitar.
      // Si para que pase ya hay que haber hecho lo que protege, no es un riesgo.
      const needed = closeImplications(
        byId,
        checks.flatMap((c) => target(c) ?? []),
      );
      if (rule.before && needed.has(rule.before)) return false;
      return !checks.every(holds) && when(checks, holds, progress, true) === "now";
    });
  });

  const { atRisk, later } = findMissables(nodes, npcs, player);
  const losses = [...atRisk, ...later].flatMap((loss) => {
    const ids = loss.ids.filter((id) => pending.has(id));
    return ids.length > 0 ? [{ ...loss, ids }] : [];
  });
  return { avoid, losses: mergeLosses(losses) };
}
