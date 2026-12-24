/** «Ruta»: qué zona toca ahora según el nivel y lo desbloqueado. Funciones puras. */
import type { Progress } from "../engine";
import type { ProgressNode, Zone } from "../model";

export const MAX_LOCKED = 5;

export interface RouteZone {
  zone: Zone;
  /** Bosses sin derrotar (ni perdidos). */
  bosses: ProgressNode[];
  /** Coleccionables y objetos clave pendientes. */
  items: ProgressNode[];
  /** Pasos de misión que se pueden hacer ya. */
  steps: ProgressNode[];
  /** Niveles que separan al personaje del rango recomendado; 0 si está dentro. */
  distance: number;
  /** Hechos y total de bosses, objetos y pasos de la zona. */
  done: number;
  total: number;
}

export interface Route {
  zones: RouteZone[];
  /** Las próximas zonas bloqueadas, por nivel. */
  locked: Zone[];
}

/** Negativo: faltan niveles; positivo: sobran; 0: dentro del rango. */
export function levelGap(level: number, [min, max]: readonly [number, number]): number {
  if (level < min) return level - min;
  return level > max ? level - max : 0;
}

const CONTENT = ["boss", "collectible", "key-item", "quest-step"];

export function suggestRoute(nodes: readonly ProgressNode[], progress: Progress, level: number): Route {
  const status = (id: string) => progress.nodes.get(id)?.status;
  const pending = (n: ProgressNode) => status(n.id) === "available" || status(n.id) === "locked";

  const contents = new Map<string, ProgressNode[]>();
  for (const node of nodes) {
    if (!node.zone || !CONTENT.includes(node.kind)) continue;
    const list = contents.get(node.zone);
    if (list) list.push(node);
    else contents.set(node.zone, [node]);
  }

  const zones: (RouteZone & { priority: boolean })[] = [];
  const locked: Zone[] = [];
  for (const zone of nodes) {
    if (zone.kind !== "zone") continue;
    const state = status(zone.id);
    if (state === "locked") locked.push(zone);
    if (state !== "available" && state !== "completed") continue;
    const inside = contents.get(zone.id) ?? [];
    const bosses = inside.filter((n) => n.kind === "boss" && pending(n));
    const items = inside.filter((n) => (n.kind === "collectible" || n.kind === "key-item") && pending(n));
    const steps = inside.filter((n) => n.kind === "quest-step" && status(n.id) === "available");
    // Una zona ya alcanzada y sin nada pendiente no sale; una sin alcanzar tiene pendiente llegar.
    if (state === "completed" && bosses.length + items.length + steps.length === 0) continue;
    zones.push({
      zone,
      bosses,
      items,
      steps,
      distance: Math.abs(levelGap(level, zone.recommendedLevel)),
      done: inside.filter((n) => status(n.id) === "completed").length,
      total: inside.length,
      priority:
        bosses.some((n) => n.kind === "boss" && n.mandatory) || items.some((n) => n.kind === "collectible"),
    });
  }

  zones.sort(
    (a, b) =>
      a.distance - b.distance ||
      Number(b.priority) - Number(a.priority) ||
      a.zone.recommendedLevel[0] - b.zone.recommendedLevel[0],
  );
  locked.sort((a, b) => a.recommendedLevel[0] - b.recommendedLevel[0]);
  return { zones, locked: locked.slice(0, MAX_LOCKED) };
}
