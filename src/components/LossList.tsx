import { useSpoilers } from "../hooks/useSpoilers";
import { useGameData } from "../state/GameDataContext";

/**
 * Lista de cosas que se pierden: los pasos de misión, bajo el nombre de su NPC; lo demás, al final.
 * Con `counts`, a partir de 3 pasos de un NPC se enseña cuántos son.
 */
export function LossList({ ids, counts = false }: { ids: readonly string[]; counts?: boolean }) {
  const { nodes } = useGameData();
  const { nameOf } = useSpoilers();
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const groups = new Map<string, string[]>();
  const others: string[] = [];
  for (const id of ids) {
    const node = byId.get(id);
    if (node?.kind === "quest-step") groups.set(node.npc, [...(groups.get(node.npc) ?? []), id]);
    else others.push(id);
  }
  const items = (list: string[]) => (
    <ul>
      {list.map((id) => (
        <li key={id}>{nameOf(id)}</li>
      ))}
    </ul>
  );

  return (
    <div className="loss-groups">
      {[...groups].map(([npc, list]) => (
        <div key={npc}>
          <p className="loss-npc">
            <strong>{nameOf(npc)}</strong>
            {counts && list.length >= 3 && <span className="group-meta"> ({list.length})</span>}
          </p>
          {items(list)}
        </div>
      ))}
      {others.length > 0 && <div>{items(others)}</div>}
    </div>
  );
}
