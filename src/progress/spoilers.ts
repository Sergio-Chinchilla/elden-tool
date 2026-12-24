/** Modo sin spoilers: qué se oculta. Funciones puras, para que todas las pantallas oculten lo mismo. */
import { isSpoiler, reachedTier, type Progress } from "../engine";
import type { Ending, Localized, Npc, ProgressNode } from "../model";

/**
 * Ids (de nodos, NPC y finales) cuyo nombre no se enseña. Un NPC se oculta si su nivel supera el alcanzado y
 * no tiene ningún paso completado; con él se ocultan sus pasos.
 */
export function hiddenIds(
  nodes: readonly ProgressNode[],
  npcs: readonly Npc[],
  progress: Progress,
  revealed: ReadonlySet<string>,
  enabled: boolean,
  endings: readonly Ending[] = [],
): Set<string> {
  const hidden = new Set<string>();
  if (!enabled) return hidden;
  const tier = reachedTier(nodes, progress);
  const npcHidden = new Set(
    npcs
      .filter(
        (npc) =>
          npc.spoilerTier > tier &&
          !npc.questSteps.some((step) => progress.nodes.get(step)?.status === "completed"),
      )
      .map((npc) => npc.id),
  );
  for (const node of nodes)
    if (isSpoiler(node, progress, tier) || (node.kind === "quest-step" && npcHidden.has(node.npc)))
      hidden.add(node.id);
  for (const id of npcHidden) hidden.add(id);
  for (const ending of endings) if (ending.spoilerTier > tier) hidden.add(ending.id);
  for (const id of revealed) hidden.delete(id);
  return hidden;
}

/**
 * Los datos del mapa traen nombres sueltos (quién da un objeto, marcadores de boss) sin nivel de
 * spoiler: se ocultan si ese nombre en inglés es el de un registro oculto y de ninguno visible.
 * «Nepheli Loux, Warrior» cuenta como «Nepheli Loux».
 */
export function hiddenByName(
  name: string,
  records: readonly { id: string; name: Localized }[],
  hidden: ReadonlySet<string>,
): string | undefined {
  const same = records.filter((r) => name === r.name.en || name.startsWith(`${r.name.en},`));
  return same.length > 0 && same.every((r) => hidden.has(r.id)) ? same[0]!.id : undefined;
}
