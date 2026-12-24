/**
 * Qué pasaría al marcar un nodo: qué se daría por hecho y qué hay que preguntar antes.
 * Código puro: no cambia la partida, solo lo calcula (lo pinta RequirementsDialog).
 */
import { requiredIds, type Condition, type Ending, type Npc, type ProgressNode } from "../model";
import { computeProgress, conditionHolds, evaluate, type PlayerState } from ".";
import { endingBlock } from "./endings";

export interface MarkOption {
  key: string;
  /** Lo que se marca al elegirla (varios ids si la opción es un subgrupo «todos»). */
  ids: string[];
}

/** Un grupo «basta con uno» sin cumplir: el usuario dice cuáles ha completado. */
export interface MarkChoice {
  key: string;
  /** Nodo cuyo requisito es este grupo. */
  node: string;
  options: MarkOption[];
}

export interface MarkPlan {
  /** Nodos que quedarían completados de rebote (sin el marcado ni lo elegido). */
  added: string[];
  choices: MarkChoice[];
  /** Nodos pendientes que dejarían de poder hacerse. */
  loses: string[];
  /** El final elegido pasaría a estar bloqueado. */
  blocksEnding: boolean;
  /** Ids que hay que guardar: el marcado y los de las opciones elegidas. */
  mark: string[];
  needsConfirm: boolean;
}

export function planMark(
  id: string,
  chosen: readonly string[],
  nodes: readonly ProgressNode[],
  npcs: readonly Npc[],
  player: PlayerState,
  target?: Ending,
): MarkPlan {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const picked = new Set(chosen);
  const before = evaluate(nodes, npcs, player).done;
  const mark = new Set([id]);
  const choices: MarkChoice[] = [];
  const seen = new Set<string>();

  // Por rondas: cada una mira los requisitos de los nodos que han entrado en la anterior.
  // Termina siempre (aunque los datos tengan ciclos) porque cada nodo se mira una sola vez.
  for (;;) {
    const { done, facts } = evaluate(nodes, npcs, { ...player, completed: [...player.completed, ...mark] });
    const fresh = [...done.keys()].filter((n) => !seen.has(n) && (n === id || !before.has(n)));
    if (fresh.length === 0) break;
    const extra: string[] = [];

    const visit = (condition: Condition, node: string, path: string) => {
      if (condition.mode !== "any" || condition.conditions.length === 1) {
        condition.conditions.forEach((item, i) => {
          if (item.type === "group") visit(item, node, `${path}.${i}`);
        });
        return;
      }
      if (conditionHolds(condition, facts)) return;
      const options: MarkOption[] = [];
      condition.conditions.forEach((item, i) => {
        const required = requiredIds(item.type === "group" ? item : { mode: "all", conditions: [item] });
        const ids = required.filter((x) => byId.has(x));
        if (ids.length === 0) return;
        const key = `${path}.${i}`;
        options.push({ key, ids });
        if (!picked.has(key)) return;
        extra.push(...ids);
        if (item.type === "group") visit(item, node, key);
      });
      if (options.length > 0) choices.push({ key: path, node, options });
    };

    for (const nodeId of fresh) {
      seen.add(nodeId);
      const requires = byId.get(nodeId)?.requires;
      if (requires) visit(requires, nodeId, nodeId);
    }
    for (const x of extra) mark.add(x);
  }

  const after = { ...player, completed: [...player.completed, ...mark] };
  const final = evaluate(nodes, npcs, after).done;
  const added = [...final.keys()].filter((n) => !before.has(n) && !mark.has(n));
  const earlier = computeProgress(nodes, npcs, player);
  const later = computeProgress(nodes, npcs, after);
  const was = earlier.nodes;
  const blocked = (progress: typeof earlier, state: PlayerState) =>
    target !== undefined && endingBlock(target, progress, evaluate(nodes, npcs, state).facts) !== undefined;
  const blocksEnding = !blocked(earlier, player) && blocked(later, after);
  const loses = [...later.nodes]
    .filter(([n, r]) => r.status === "lost" && ["available", "locked"].includes(was.get(n)!.status))
    .map(([n]) => n);
  const own = requiredIds(byId.get(id)?.requires);
  // Que solo se deduzca la zona donde está (la de un boss, por ejemplo) no merece un aviso.
  const needsConfirm =
    choices.length > 0 ||
    loses.length > 0 ||
    blocksEnding ||
    added.some((n) => own.includes(n) || byId.get(n)!.kind !== "zone");
  return { added, choices, loses, blocksEnding, mark: [...mark], needsConfirm };
}
