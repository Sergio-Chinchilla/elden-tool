/**
 * «Se pierden»: lo que tiene `lostIf` y los pasos de los NPC con `failsIf`, agrupado por lo que lo
 * desencadena. Funciones puras.
 */
import {
  closeImplications,
  computeProgress,
  conditionHolds,
  evaluate,
  type PlayerState,
  type Progress,
} from "../engine";
import type { Check, Condition, Npc, ProgressNode } from "../model";

/** Comprobaciones que, juntas, hacen perder algo. */
export type Trigger = Check[];

export interface Loss {
  key: string;
  checks: Trigger;
  /** Nodos que se pierden. */
  ids: string[];
}

export interface Missables {
  /** El desencadenante ya se puede cumplir. */
  atRisk: Loss[];
  later: Loss[];
  lost: Loss[];
}

/** Cada forma de que se cumpla la condición; lo que va en un grupo «all», junto. */
export function triggers(condition: Condition): Trigger[] {
  const options = condition.conditions.map((c) => (c.type === "group" ? triggers(c) : [[c]]));
  if (condition.mode === "any") return options.flat();
  return options.reduce<Trigger[]>((done, next) => done.flatMap((a) => next.map((b) => [...a, ...b])), [[]]);
}

/** Nodo que hay que completar para que se cumpla; undefined si no depende de completar uno. */
export function target(check: Check): string | undefined {
  if (check.type === "boss") return check.state === "defeated" ? check.boss : undefined;
  if (check.type === "zone") return check.state === "reached" ? check.zone : undefined;
  if (check.type === "event") return check.state === "happened" ? check.event : undefined;
  if (check.type === "item") return check.state === "obtained" ? check.item : undefined;
  if (check.type === "quest-step") return check.state === "done" ? check.step : undefined;
  return undefined;
}

/**
 * Si el desencadenante todavía puede llegar a cumplirse: "now" (lo que falta está disponible),
 * "later" o undefined (ya no puede). Matar a un NPC, subir de nivel o juntar objetos es "later";
 * con `npcAnytime`, matar o enfadar a un NPC cuenta como "now".
 */
export function when(
  checks: Trigger,
  holds: (check: Check) => boolean,
  progress: Progress,
  npcAnytime = false,
) {
  let now = true;
  for (const check of checks) {
    if (holds(check)) continue;
    const id = target(check);
    if (id) {
      const status = progress.nodes.get(id)?.status;
      if (status === "lost" || status === "completed") return undefined;
      if (status !== "available") now = false;
    } else if (check.type === "count" || check.type === "level") now = false;
    else if (check.type === "npc" && check.state !== "alive")
      now = now && npcAnytime && (check.state === "dead" || check.state === "hostile");
    else return undefined; // «Todavía no» algo que ya ha pasado.
  }
  return now ? "now" : "later";
}

export function findMissables(
  nodes: readonly ProgressNode[],
  npcs: readonly Npc[],
  player: PlayerState,
): Missables {
  const progress = computeProgress(nodes, npcs, player);
  const { facts } = evaluate(nodes, npcs, player);
  const holds = (check: Check) => conditionHolds({ mode: "all", conditions: [check] }, facts);
  const npcById = new Map(npcs.map((n) => [n.id, n]));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  /** Todo lo que hay que haber hecho para que se cumpla un desencadenante. */
  const needs = (checks: Trigger) =>
    closeImplications(
      byId,
      checks.flatMap((c) => target(c) ?? []),
    );
  const lists = {
    atRisk: new Map<string, Loss>(),
    later: new Map<string, Loss>(),
    lost: new Map<string, Loss>(),
  };

  const add = (list: keyof Missables, checks: Trigger, id: string) => {
    const key = checks
      .map((c) => JSON.stringify(c))
      .sort()
      .join("+");
    const loss = lists[list].get(key) ?? { key, checks, ids: [] };
    lists[list].set(key, loss);
    if (!loss.ids.includes(id)) loss.ids.push(id);
  };

  for (const node of nodes) {
    const result = progress.nodes.get(node.id)!;
    if (result.status === "completed") continue;
    const npc = node.kind === "quest-step" ? npcById.get(node.npc) : undefined;
    const all = [node.lostIf, npc?.failsIf].flatMap((c) => (c ? triggers(c) : []));
    if (result.status === "lost") {
      let cause = all.find((checks) => checks.every(holds));
      // La misión acabó mal porque lo ha dicho el usuario: el motivo es el estado del NPC.
      if (!cause && npc) cause = [{ type: "npc", npc: npc.id, state: facts.npcState(npc.id) }];
      if (cause) add("lost", cause, node.id);
      continue;
    }
    for (const checks of all) {
      // Si ya se cumple y aun así no está perdido, manda lo que ha dicho el usuario del NPC.
      if (checks.every(holds)) continue;
      // Si para que pase hay que haber hecho antes este nodo, no se puede perder así.
      if (needs(checks).has(node.id)) continue;
      const time = when(checks, holds, progress);
      if (time) add(time === "now" ? "atRisk" : "later", checks, node.id);
    }
  }

  return {
    atRisk: [...lists.atRisk.values()],
    later: [...lists.later.values()],
    lost: [...lists.lost.values()],
  };
}

export interface MergedLoss {
  key: string;
  /** Cualquiera de ellos hace perder lo mismo. */
  triggers: Trigger[];
  ids: string[];
}

/** Junta en una sola ficha los desencadenantes que pierden exactamente lo mismo. */
export function mergeLosses(losses: readonly Loss[]): MergedLoss[] {
  const merged = new Map<string, MergedLoss>();
  for (const { checks, ids } of losses) {
    const key = [...ids].sort().join("+");
    const found = merged.get(key);
    if (found) found.triggers.push(checks);
    else merged.set(key, { key, triggers: [checks], ids });
  }
  return [...merged.values()];
}
