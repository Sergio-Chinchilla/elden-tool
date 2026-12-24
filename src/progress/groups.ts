/** Qué nodos enseña cada pestaña de «Progreso» y cómo se agrupan. Funciones puras. */
import type { NodeStatus, Progress } from "../engine";
import type { NodeKind, ProgressNode, Region } from "../model";

/** Las misiones tienen su propia vista, agrupadas por NPC. */
export const PROGRESS_TABS = ["zone", "boss", "event", "key-item", "collectible", "quest-step"] as const;
export type ProgressTab = (typeof PROGRESS_TABS)[number] & NodeKind;

export const STATUS_FILTERS = ["all", "available", "completed", "locked", "lost"] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];

export interface NodeGroup {
  region: Region | undefined;
  nodes: ProgressNode[];
  /** Recuento del grupo entero, sin aplicar el filtro de estado. */
  count: GroupCount;
}

export interface GroupCount {
  done: number;
  total: number;
  available: number;
}

export function countIds(ids: readonly string[], progress: Progress): GroupCount {
  const is = (status: NodeStatus) => ids.filter((id) => progress.nodes.get(id)?.status === status).length;
  return { total: ids.length, done: is("completed"), available: is("available") };
}

/** Región de un nodo: la suya o la de su zona. */
export function regionOf(node: ProgressNode, byId: ReadonlyMap<string, ProgressNode>): string | undefined {
  if (node.region) return node.region;
  const zone = node.zone ? byId.get(node.zone) : undefined;
  return zone?.region;
}

/** Agrupa por región, en el orden del mapa; dentro, el orden de los datos (el de la ruta recomendada). */
export function groupByRegion(
  nodes: readonly ProgressNode[],
  regions: readonly Region[],
  progress: Progress,
  tab: ProgressTab,
  status: StatusFilter,
): NodeGroup[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const groups = new Map<string | undefined, ProgressNode[]>();
  for (const node of nodes) {
    if (node.kind !== tab) continue;
    const region = regionOf(node, byId);
    groups.set(region, [...(groups.get(region) ?? []), node]);
  }
  const regionById = new Map(regions.map((r) => [r.id, r]));
  const visible = (n: ProgressNode) => status === "all" || progress.nodes.get(n.id)?.status === status;
  return [...groups.entries()]
    .map(([id, list]) => ({
      region: id ? regionById.get(id) : undefined,
      nodes: list.filter(visible),
      count: countIds(
        list.map((n) => n.id),
        progress,
      ),
    }))
    .filter((group) => group.nodes.length > 0)
    .sort((a, b) => (a.region?.order ?? 999) - (b.region?.order ?? 999));
}

/** Completados y total de un tipo de nodo. */
export function countDone(nodes: readonly ProgressNode[], progress: Progress, kind: NodeKind) {
  return countIds(
    nodes.filter((n) => n.kind === kind).map((n) => n.id),
    progress,
  );
}
