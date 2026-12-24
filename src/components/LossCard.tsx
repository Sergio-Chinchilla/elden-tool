import { useSpoilers } from "../hooks/useSpoilers";
import { useI18n } from "../i18n";
import { collectConditionRefs } from "../model";
import { describeCondition, isGroup } from "../progress/describe";
import type { MergedLoss, Trigger } from "../progress/missables";
import { useGameData } from "../state/GameDataContext";
import { LossList } from "./LossList";
import { RevealButton } from "./RevealButton";

/** Ficha de «Es perden» y de los riesgos de un final: qué lo provoca y qué se pierde. */
export function LossCard({ loss, past = false }: { loss: MergedLoss; past?: boolean }) {
  const { t } = useI18n();
  const { nodes } = useGameData();
  const { isHidden, nameOf } = useSpoilers();
  const byId = new Map(nodes.map((n) => [n.id, n]));

  /** Las condiciones de un desencadenante en frases («Rykard: derrotat»). */
  const phrases = (checks: Trigger) =>
    describeCondition({ mode: "all", conditions: checks }, nameOf).items.flatMap((item) =>
      isGroup(item) ? [] : [t(item.key, item.params)],
    );
  // Todo lo que nombra la ficha: los desencadenantes, lo perdido y sus NPC.
  const named = [
    ...loss.triggers.flatMap((checks) =>
      collectConditionRefs({ mode: "all", conditions: checks }).map((r) => r.id),
    ),
    ...loss.ids.flatMap((id) => {
      const node = byId.get(id);
      return node?.kind === "quest-step" ? [id, node.npc] : [id];
    }),
  ];
  const hidden = [...new Set(named.filter(isHidden))];
  const several = loss.triggers.length > 1;
  // Una sola causa: una línea por condición. Varias causas: una línea por causa.
  const lines = several
    ? loss.triggers.map((checks) => phrases(checks).join(` ${t("missables.and")} `))
    : phrases(loss.triggers[0]!).map((line, i) => (i === 0 ? line : `${t("missables.and")} ${line}`));

  return (
    <li className="panel loss-card">
      {several && <p className="muted">{t("missables.anyOf")}</p>}
      <h4 className="loss-title">
        {lines.map((line, i) => (
          <span key={i}>{line}</span>
        ))}
      </h4>
      <p className="muted">{t(past ? "missables.youLost" : "missables.youLose")}</p>
      <LossList ids={loss.ids} />
      {hidden.length > 0 && <RevealButton ids={hidden} all />}
    </li>
  );
}
