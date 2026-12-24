import type { Condition, ConditionRefKind } from "./condition";
import { collectConditionRefs } from "./condition";
import type { CuratedData, GeneratedData } from "./collections";
import type { MapData } from "./location";
import type { ProgressNode } from "./progress";

/**
 * Comprobaciones de integridad que un esquema por registro no puede hacer:
 * ids duplicados, referencias a ids inexistentes y ciclos en requires/implies.
 *
 * Las comprobaciones que necesitan el motor (nodos inalcanzables desde una partida
 * vacía, finales imposibles) se añaden en la fase 1.
 */

export interface IntegrityIssue {
  /** Fichero de origen, p. ej. "bosses". */
  collection: string;
  /** Registro afectado. */
  id: string;
  message: string;
}

export function progressNodes(data: CuratedData): ProgressNode[] {
  return [
    ...data.zones,
    ...data.bosses,
    ...data.events,
    ...data["key-items"],
    ...data.collectibles,
    ...data["quest-steps"],
  ];
}

/** Referencias a nodos en positivo ("está completado"): son las que crean dependencias. */
function positiveNodeRefs(condition: Condition | undefined): string[] {
  return collectConditionRefs(condition)
    .filter((ref) => ref.positive)
    .map((ref) => ref.id);
}

const REF_LABEL: Record<ConditionRefKind, string> = {
  boss: "el boss",
  zone: "la zona",
  event: "el evento",
  "key-item": "el objeto clave",
  "quest-step": "el paso de misión",
  npc: "el NPC",
  tag: "la etiqueta",
};

export function checkIntegrity(curated: CuratedData, generated: GeneratedData): IntegrityIssue[] {
  const issues: IntegrityIssue[] = [];
  const issue = (collection: string, id: string, message: string) => issues.push({ collection, id, message });

  // --- Ids únicos en todo el proyecto ---------------------------------------
  const owner = new Map<string, string>();
  const register = (collection: string, id: string) => {
    const previous = owner.get(id);
    if (previous) issue(collection, id, `id duplicado (ya existe en ${previous})`);
    else owner.set(id, collection);
  };
  for (const [collection, records] of Object.entries(curated)) {
    if (collection === "item-extras") continue; // referencia a objetos, no define ids nuevos
    for (const r of records) register(collection, r.id);
  }
  for (const [collection, records] of Object.entries(generated)) {
    for (const r of records) register(collection, r.id);
  }

  // --- Índices ---------------------------------------------------------------
  const nodes = progressNodes(curated);
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const regionIds = new Set(curated.regions.map((r) => r.id));
  const zoneIds = new Set(curated.zones.map((z) => z.id));
  const npcIds = new Set(curated.npcs.map((n) => n.id));
  const tagById = new Map(curated.tags.map((t) => [t.id, t]));
  const items = Object.values(generated).flat();
  const itemIds = new Set(items.map((i) => i.id));

  // Cada referencia de una condición tiene que existir y ser del tipo correcto
  // (en `type: boss` solo vale el id de un boss, en `type: npc` el de un NPC…).
  const checkCondition = (collection: string, id: string, field: string, c?: Condition) => {
    for (const ref of collectConditionRefs(c)) {
      const what = `${field}: ${REF_LABEL[ref.kind]} "${ref.id}"`;
      if (ref.kind === "npc") {
        if (!npcIds.has(ref.id)) issue(collection, id, `${what} no existe`);
      } else if (ref.kind === "tag") {
        const tag = tagById.get(ref.id);
        if (!tag) issue(collection, id, `${what} no existe`);
        else if (tag.kind !== "progress")
          issue(collection, id, `${what} es de tipo "${tag.kind}"; en condiciones solo vale "progress"`);
      } else {
        const node = nodeById.get(ref.id);
        if (!node) issue(collection, id, `${what} no existe`);
        else if (node.kind !== ref.kind) issue(collection, id, `${what} es un nodo de tipo "${node.kind}"`);
      }
    }
  };
  const checkTags = (collection: string, id: string, tags: string[] | undefined, allowed: string[]) => {
    for (const t of tags ?? []) {
      const tag = tagById.get(t);
      if (!tag) issue(collection, id, `la etiqueta "${t}" no existe`);
      else if (!allowed.includes(tag.kind))
        issue(
          collection,
          id,
          `la etiqueta "${t}" es de tipo "${tag.kind}" y aquí solo se admite ${allowed.join("/")}`,
        );
    }
  };

  // --- Nodos de progresión ---------------------------------------------------
  for (const node of nodes) {
    const col = `${node.kind}s`;
    if (node.region && !regionIds.has(node.region))
      issue(col, node.id, `la región "${node.region}" no existe`);
    if (node.zone && !zoneIds.has(node.zone)) issue(col, node.id, `la zona "${node.zone}" no existe`);
    if (node.kind === "zone" && node.parent && !zoneIds.has(node.parent))
      issue(col, node.id, `la zona padre "${node.parent}" no existe`);
    if (node.kind === "zone" && !node.region && !node.parent)
      issue(col, node.id, "una zona necesita `region` o `parent`");
    if (node.kind === "quest-step" && !npcIds.has(node.npc))
      issue(col, node.id, `el NPC "${node.npc}" no existe`);
    checkCondition(col, node.id, "requires", node.requires);
    checkCondition(col, node.id, "lostIf", node.lostIf);
    for (const i of node.implies ?? [])
      if (!nodeById.has(i)) issue(col, node.id, `implies: el nodo "${i}" no existe`);
    checkTags(col, node.id, node.tags, ["progress"]);
  }

  // --- NPC -------------------------------------------------------------------
  for (const npc of curated.npcs) {
    checkCondition("npcs", npc.id, "failsIf", npc.failsIf);
    for (const stepId of npc.questSteps) {
      const step = nodeById.get(stepId);
      if (!step) issue("npcs", npc.id, `el paso de misión "${stepId}" no existe`);
      else if (step.kind !== "quest-step")
        issue("npcs", npc.id, `"${stepId}" no es un paso de misión (es ${step.kind})`);
      else if (step.npc !== npc.id) issue("npcs", npc.id, `el paso "${stepId}" pertenece a "${step.npc}"`);
    }
  }
  for (const step of curated["quest-steps"]) {
    const npc = curated.npcs.find((n) => n.id === step.npc);
    if (npc && !npc.questSteps.includes(step.id))
      issue("quest-steps", step.id, `no aparece en questSteps de "${npc.id}"`);
  }

  // --- Finales ---------------------------------------------------------------
  for (const ending of curated.endings) {
    for (const s of ending.steps)
      if (!nodeById.has(s)) issue("endings", ending.id, `steps: el nodo "${s}" no existe`);
    checkCondition("endings", ending.id, "blockedIf", ending.blockedIf);
    ending.avoid.forEach((rule, i) => {
      checkCondition("endings", ending.id, `avoid[${i}].condition`, rule.condition);
      if (rule.before && !nodeById.has(rule.before))
        issue("endings", ending.id, `avoid[${i}].before: el nodo "${rule.before}" no existe`);
    });
  }

  // --- Catálogo --------------------------------------------------------------
  const buildTagKinds = ["mechanic", "theme", "type", "stat"];
  const seenExtras = new Set<string>();
  for (const extra of curated["item-extras"]) {
    if (seenExtras.has(extra.id)) issue("item-extras", extra.id, "objeto repetido");
    seenExtras.add(extra.id);
    if (!itemIds.has(extra.id)) issue("item-extras", extra.id, "el objeto no existe en data/generated");
    checkTags("item-extras", extra.id, extra.tags, buildTagKinds);
    if (extra.acquisition?.zone && !zoneIds.has(extra.acquisition.zone))
      issue("item-extras", extra.id, `acquisition.zone: la zona "${extra.acquisition.zone}" no existe`);
    checkCondition("item-extras", extra.id, "acquisition.requires", extra.acquisition?.requires);
    checkCondition("item-extras", extra.id, "acquisition.lostIf", extra.acquisition?.lostIf);
  }
  for (const build of curated.builds) {
    for (const i of build.items) if (!itemIds.has(i)) issue("builds", build.id, `el objeto "${i}" no existe`);
    checkTags("builds", build.id, build.tags, buildTagKinds);
  }

  // --- Ciclos en requires y en implies ---------------------------------------
  // Se revisan por separado: "A implies B" + "B requires A" es legítimo
  // (p. ej. matar a Godrick da su Gran Runa, y la runa requiere matarlo).
  const requiresEdges = new Map(nodes.map((n) => [n.id, positiveNodeRefs(n.requires)]));
  const impliesEdges = new Map(nodes.map((n) => [n.id, n.implies ?? []]));
  for (const cycle of findCycles(requiresEdges)) {
    issue("progreso", cycle[0]!, `ciclo en requires: ${cycle.join(" → ")}`);
  }
  for (const cycle of findCycles(impliesEdges)) {
    issue("progreso", cycle[0]!, `ciclo en implies: ${cycle.join(" → ")}`);
  }

  return issues;
}

/** Devuelve un ciclo por cada componente con ciclos (DFS iterativo con colores). */
export function findCycles(edges: Map<string, string[]>): string[][] {
  const WHITE = 0,
    GREY = 1,
    BLACK = 2;
  const color = new Map<string, number>();
  const cycles: string[][] = [];

  for (const start of edges.keys()) {
    if ((color.get(start) ?? WHITE) !== WHITE) continue;
    const stack: { id: string; next: number }[] = [{ id: start, next: 0 }];
    const path: string[] = [start];
    color.set(start, GREY);

    while (stack.length > 0) {
      const frame = stack[stack.length - 1]!;
      const targets = edges.get(frame.id) ?? [];
      if (frame.next < targets.length) {
        const target = targets[frame.next++]!;
        const c = color.get(target) ?? WHITE;
        if (c === GREY) {
          cycles.push([...path.slice(path.indexOf(target)), target]);
        } else if (c === WHITE && edges.has(target)) {
          color.set(target, GREY);
          stack.push({ id: target, next: 0 });
          path.push(target);
        }
      } else {
        color.set(frame.id, BLACK);
        stack.pop();
        path.pop();
      }
    }
  }
  return cycles;
}

/** Referencias entre los datos curados y los del mapa (gracias, puntos de boss y objetos). */
export function checkMapIntegrity(
  curated: CuratedData,
  generated: GeneratedData,
  map: MapData,
): IntegrityIssue[] {
  const issues: IntegrityIssue[] = [];
  const graceIds = new Set(map.graces.map((g) => g.id));
  const markerIds = new Set(map.bossMarkers.map((m) => m.id));
  const itemIds = new Set(
    Object.values(generated)
      .flat()
      .map((i) => i.id),
  );

  const bossByMarker = new Map<string, string>();
  for (const boss of curated.bosses) {
    if (!boss.marker) continue;
    const other = bossByMarker.get(boss.marker);
    if (!markerIds.has(boss.marker))
      issues.push({ collection: "bosses", id: boss.id, message: `marker: "${boss.marker}" no existe` });
    else if (other)
      issues.push({ collection: "bosses", id: boss.id, message: `marker: ya lo usa "${other}"` });
    bossByMarker.set(boss.marker, boss.id);
  }
  for (const extra of curated["item-extras"]) {
    const grace = extra.acquisition?.grace;
    if (grace && !graceIds.has(grace))
      issues.push({ collection: "item-extras", id: extra.id, message: `la gracia "${grace}" no existe` });
  }
  for (const item of map.itemLocations) {
    if (!itemIds.has(item.id))
      issues.push({ collection: "item-locations", id: item.id, message: "el objeto no existe" });
    for (const place of item.places)
      if (!graceIds.has(place.grace))
        issues.push({
          collection: "item-locations",
          id: item.id,
          message: `la gracia "${place.grace}" no existe`,
        });
  }
  return issues;
}
