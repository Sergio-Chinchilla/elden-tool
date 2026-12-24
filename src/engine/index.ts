/**
 * Motor de progresión. Código puro, sin React, cubierto por tests (DOCUMENTATION.md §4).
 *
 * Entrada: los datos (nodos y NPC) y lo que el usuario ha marcado.
 * Salida: qué está hecho, qué se deduce, qué está disponible, bloqueado o perdido, y por qué.
 */
import {
  requiredIds,
  type Check,
  type Condition,
  type Npc,
  type NpcState,
  type ProgressNode,
} from "../model";

export type NodeStatus = "completed" | "lost" | "available" | "locked";

export interface PlayerState {
  /** Ids marcados por el usuario. */
  completed: readonly string[];
  npcStates: Readonly<Record<string, NpcState>>;
  level: number;
}

export interface NodeResult {
  status: NodeStatus;
  /** Id del nodo del que se deduce; undefined si lo ha marcado el usuario o no está completado. */
  deducedFrom?: string;
  /** Si está bloqueado o perdido: la parte de la condición que lo explica. */
  because?: Condition;
  /** Perdido porque la misión de este NPC ha terminado mal. */
  lostNpc?: string;
}

export interface Progress {
  nodes: Map<string, NodeResult>;
  npcs: Map<string, NpcState>;
}

/**
 * Cierre de implicaciones: a partir de lo marcado, todo lo que se da por hecho.
 * Devuelve cada nodo completado con el nodo del que se deduce (undefined = marcado a mano).
 *
 * De un nodo completado se deducen: sus `implies`, todos sus requisitos obligatorios (`requiredIds`)
 * y la zona donde está, con sus zonas contenedoras.
 */
export function closeImplications(
  nodes: ReadonlyMap<string, ProgressNode>,
  marked: readonly string[],
): Map<string, string | undefined> {
  const done = new Map<string, string | undefined>();
  const queue: string[] = [];
  for (const id of marked)
    if (nodes.has(id) && !done.has(id)) {
      done.set(id, undefined);
      queue.push(id);
    }
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i]!;
    const node = nodes.get(id)!;
    const implied = [
      ...(node.implies ?? []),
      ...requiredIds(node.requires),
      node.zone,
      node.kind === "zone" ? node.parent : undefined,
    ];
    for (const next of implied)
      if (next && nodes.has(next) && !done.has(next)) {
        done.set(next, id);
        queue.push(next);
      }
  }
  return done;
}

export interface Facts {
  isDone: (id: string) => boolean;
  npcState: (id: string) => NpcState;
  countTag: (tag: string) => number;
  level: number;
}

function checkHolds(check: Check, facts: Facts): boolean {
  switch (check.type) {
    case "boss":
      return facts.isDone(check.boss) === (check.state === "defeated");
    case "zone":
      return facts.isDone(check.zone) === (check.state === "reached");
    case "event":
      return facts.isDone(check.event) === (check.state === "happened");
    case "item":
      return facts.isDone(check.item) === (check.state === "obtained");
    case "quest-step":
      return facts.isDone(check.step) === (check.state === "done");
    case "npc": {
      const state = facts.npcState(check.npc);
      // "Vivo" también vale si su misión ha terminado, bien o mal, mientras siga siendo amistoso.
      if (check.state === "alive") return state !== "dead" && state !== "hostile";
      return state === check.state;
    }
    case "count":
      return facts.countTag(check.tag) >= check.gte;
    case "level":
      return facts.level >= check.gte;
  }
}

export function conditionHolds(condition: Condition, facts: Facts): boolean {
  const holds = (c: Condition["conditions"][number]) =>
    c.type === "group" ? conditionHolds(c, facts) : checkHolds(c, facts);
  return condition.mode === "all" ? condition.conditions.every(holds) : condition.conditions.some(holds);
}

/** La parte de la condición que se cumple (`met`) o que falta (`!met`), con la misma estructura. */
function part(condition: Condition, facts: Facts, met: boolean): Condition {
  return {
    mode: condition.mode,
    conditions: condition.conditions.filter(
      (c) => (c.type === "group" ? conditionHolds(c, facts) : checkHolds(c, facts)) === met,
    ),
  };
}

/** Zona donde está un nodo (o zona contenedora, si el nodo es una zona). */
const placeOf = (node: ProgressNode) => node.zone ?? (node.kind === "zone" ? node.parent : undefined);

/** true si todavía no se puede entrar en la zona: le faltan requisitos a ella o a la que la contiene. */
function zoneLocked(
  id: string | undefined,
  nodes: ReadonlyMap<string, ProgressNode>,
  facts: Facts,
): boolean {
  const zone = id === undefined ? undefined : nodes.get(id);
  if (!zone || facts.isDone(zone.id)) return false;
  if (zone.requires && !conditionHolds(zone.requires, facts)) return true;
  return zoneLocked(placeOf(zone), nodes, facts);
}

/** Lo que le falta a un nodo para estar disponible: llegar a su zona, si está cerrada, y sus requisitos. */
function missing(
  node: ProgressNode,
  nodes: ReadonlyMap<string, ProgressNode>,
  facts: Facts,
): Condition | undefined {
  const own =
    node.requires && !conditionHolds(node.requires, facts) ? part(node.requires, facts, false) : undefined;
  const place = placeOf(node);
  if (!place || !zoneLocked(place, nodes, facts)) return own;
  const zone = { type: "zone", zone: place, state: "reached" } as const;
  if (!own) return { mode: "all", conditions: [zone] };
  return {
    mode: "all",
    conditions: [zone, ...(own.mode === "all" ? own.conditions : [{ type: "group" as const, ...own }])],
  };
}

/** Lo completado, el estado de cada NPC y los hechos contra los que se comprueban las condiciones. */
export function evaluate(nodeList: readonly ProgressNode[], npcList: readonly Npc[], player: PlayerState) {
  const nodes = new Map(nodeList.map((n) => [n.id, n]));
  const done = closeImplications(nodes, player.completed);

  const tagCounts = new Map<string, number>();
  for (const id of done.keys())
    for (const tag of nodes.get(id)?.tags ?? []) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);

  // Estado de los NPC en dos pasos: primero lo que dice el usuario y después lo que se deduce de
  // `failsIf`, mirando solo lo primero. Así dos misiones que dependen una de otra no forman un bucle.
  const baseFacts: Facts = {
    isDone: (id) => done.has(id),
    npcState: (id) => player.npcStates[id] ?? "alive",
    countTag: (tag) => tagCounts.get(tag) ?? 0,
    level: player.level,
  };
  const npcs = new Map<string, NpcState>();
  for (const npc of npcList) {
    const saved = player.npcStates[npc.id];
    const allDone = npc.questSteps.length > 0 && npc.questSteps.every((s) => done.has(s));
    const deduced: NpcState = allDone
      ? "quest-completed"
      : npc.failsIf && conditionHolds(npc.failsIf, baseFacts)
        ? "quest-failed"
        : "alive";
    npcs.set(npc.id, saved && saved !== "alive" ? saved : deduced);
  }
  const facts: Facts = { ...baseFacts, npcState: (id) => npcs.get(id) ?? "alive" };
  return { done, npcs, facts };
}

export function computeProgress(
  nodeList: readonly ProgressNode[],
  npcList: readonly Npc[],
  player: PlayerState,
): Progress {
  const { done, npcs, facts } = evaluate(nodeList, npcList, player);
  const nodes = new Map(nodeList.map((n) => [n.id, n]));
  const results = new Map<string, NodeResult>();
  for (const node of nodeList) {
    if (done.has(node.id)) {
      const from = done.get(node.id);
      results.set(node.id, { status: "completed", ...(from ? { deducedFrom: from } : {}) });
      continue;
    }
    const npcState = node.kind === "quest-step" ? facts.npcState(node.npc) : undefined;
    if (node.lostIf && conditionHolds(node.lostIf, facts))
      results.set(node.id, { status: "lost", because: part(node.lostIf, facts, true) });
    else if (node.kind === "quest-step" && (npcState === "dead" || npcState === "quest-failed"))
      results.set(node.id, { status: "lost", lostNpc: node.npc });
    else {
      const because = missing(node, nodes, facts);
      results.set(node.id, because ? { status: "locked", because } : { status: "available" });
    }
  }
  return { nodes: results, npcs };
}

/** Ids de todo lo completado, marcado o deducido. */
export function doneIds(progress: Progress): Set<string> {
  return new Set([...progress.nodes].filter(([, r]) => r.status === "completed").map(([id]) => id));
}

/**
 * Modo sin spoilers: hasta qué nivel de spoiler ha llegado la partida (el más alto entre lo completado).
 * Un nodo bloqueado de un nivel superior se muestra como «???».
 */
export function reachedTier(nodeList: readonly ProgressNode[], progress: Progress): number {
  return nodeList.reduce(
    (tier, n) => (progress.nodes.get(n.id)?.status === "completed" ? Math.max(tier, n.spoilerTier) : tier),
    0,
  );
}

export function isSpoiler(node: ProgressNode, progress: Progress, tier: number): boolean {
  return progress.nodes.get(node.id)?.status === "locked" && node.spoilerTier > tier;
}
