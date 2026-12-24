/**
 * Validación del grafo jugándolo (DOCUMENTATION §4.6): desde una partida vacía se llega a todo y cada
 * final se puede completar. La llama scripts/validate-data.ts.
 */
import type { Condition, Ending, IntegrityIssue, Npc, ProgressNode } from "../model";
import { computeProgress, evaluate, type PlayerState } from ".";
import { endingBlock } from "./endings";

const player = (completed: string[]): PlayerState => ({ completed, npcStates: {}, level: 713 });

/** Nodos a los que no se llega ni haciendo todo lo posible, sin contar lo que se pierde. */
function unreachable(nodes: readonly ProgressNode[], npcs: readonly Npc[]): IntegrityIssue[] {
  const free = nodes.map((n) => ({ ...n, lostIf: undefined }));
  const freeNpcs = npcs.map((n) => ({ ...n, failsIf: undefined }));
  const done: string[] = [];
  for (;;) {
    const progress = computeProgress(free, freeNpcs, player(done));
    const open = [...progress.nodes].filter(([, r]) => r.status === "available").map(([id]) => id);
    if (open.length === 0)
      return [...progress.nodes]
        .filter(([, r]) => r.status !== "completed")
        .map(([id]) => ({
          collection: "progreso",
          id,
          message: "no se puede llegar a él desde una partida vacía",
        }));
    done.push(...open);
  }
}

/** Juega un final: hace sus pasos en orden, consiguiendo antes lo que pida cada uno. */
export function simulate(
  ending: Ending,
  nodes: readonly ProgressNode[],
  npcs: readonly Npc[],
  /** Recibe lo marcado después de cada paso. */
  onStep?: (marked: readonly string[]) => void,
): string | undefined {
  const marked: string[] = [];
  const status = (id: string) => computeProgress(nodes, npcs, player(marked)).nodes.get(id);

  const complete = (id: string, seen: Set<string>): boolean => {
    let result = status(id);
    if (!result || result.status === "lost") return false;
    if (result.status === "completed") return true;
    if (result.status === "locked") {
      if (seen.has(id)) return false;
      seen.add(id);
      satisfy(result.because!, seen);
      result = status(id)!;
      if (result.status === "completed") return true;
      if (result.status !== "available") return false;
    }
    marked.push(id);
    return true;
  };

  const satisfy = (condition: Condition, seen: Set<string>): boolean => {
    const one = (check: Condition["conditions"][number]): boolean => {
      switch (check.type) {
        case "group":
          return satisfy(check, seen);
        case "boss":
          return check.state === "defeated" && complete(check.boss, seen);
        case "zone":
          return check.state === "reached" && complete(check.zone, seen);
        case "event":
          return check.state === "happened" && complete(check.event, seen);
        case "item":
          return check.state === "obtained" && complete(check.item, seen);
        case "quest-step":
          return check.state === "done" && complete(check.step, seen);
        case "count": {
          const tagged = nodes.filter((n) => n.tags?.includes(check.tag));
          const have = () => tagged.filter((n) => status(n.id)?.status === "completed").length;
          for (const node of tagged) {
            if (have() >= check.gte) break;
            complete(node.id, seen);
          }
          return have() >= check.gte;
        }
        default:
          // Nivel (se juega al máximo) y estado de NPC (lo decide el jugador).
          return true;
      }
    };
    // En un «basta con una» se para en la primera que sale bien.
    return condition.mode === "all" ? condition.conditions.every(one) : condition.conditions.some(one);
  };

  for (const step of ending.steps) {
    if (!complete(step, new Set())) return `no se puede completar el paso "${step}"`;
    const { facts } = evaluate(nodes, npcs, player(marked));
    if (endingBlock(ending, computeProgress(nodes, npcs, player(marked)), facts))
      return `queda bloqueado después del paso "${step}"`;
    onStep?.(marked);
  }
  return undefined;
}

export function checkReachability(
  nodes: readonly ProgressNode[],
  npcs: readonly Npc[],
  endings: readonly Ending[],
): IntegrityIssue[] {
  return [
    ...unreachable(nodes, npcs),
    ...endings.flatMap((ending) => {
      const problem = simulate(ending, nodes, npcs);
      return problem ? [{ collection: "endings", id: ending.id, message: problem }] : [];
    }),
  ];
}
