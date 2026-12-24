import { useMemo } from "react";
import { LossList } from "../components/LossList";
import { RevealButton } from "../components/RevealButton";
import { useSpoilers } from "../hooks/useSpoilers";
import { useI18n } from "../i18n";
import { collectConditionRefs } from "../model";
import { describeCondition, isGroup } from "../progress/describe";
import { findMissables, mergeLosses, type MergedLoss, type Trigger } from "../progress/missables";
import { useGameData } from "../state/GameDataContext";
import { useSave } from "../state/SaveContext";

export function MissablesPage() {
  const { t } = useI18n();
  const { nodes, npcs } = useGameData();
  const { save } = useSave();
  const { isHidden, nameOf } = useSpoilers();
  const { completed, npcStates } = save;
  const { level } = save.player;
  const { atRisk, later, lost } = useMemo(() => {
    const found = findMissables(nodes, npcs, { completed, npcStates, level });
    return {
      atRisk: mergeLosses(found.atRisk),
      later: mergeLosses(found.later),
      lost: mergeLosses(found.lost),
    };
  }, [nodes, npcs, completed, npcStates, level]);
  const byId = new Map(nodes.map((n) => [n.id, n]));

  /** Las condiciones de un desencadenante en frases («Rykard: derrotat»). */
  const phrases = (checks: Trigger) =>
    describeCondition({ mode: "all", conditions: checks }, nameOf).items.flatMap((item) =>
      isGroup(item) ? [] : [t(item.key, item.params)],
    );

  const card = (loss: MergedLoss, past: boolean) => {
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
      <li key={loss.key} className="panel loss-card">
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
  };

  const folded = (title: string, list: MergedLoss[], past: boolean) =>
    list.length > 0 && (
      <details className="progress-group">
        <summary>
          <h3>{title}</h3>
          <span className="group-meta">{list.length}</span>
        </summary>
        <ul className="loss-list">{list.map((loss) => card(loss, past))}</ul>
      </details>
    );

  return (
    <section className="page missables-page" aria-labelledby="missables-title">
      <h2 id="missables-title" className="page-title">
        {t("nav.missables")}
      </h2>
      <p className="page-lead">{t("section.missables")}</p>

      <section className="at-risk" aria-labelledby="risk-title">
        <h3 id="risk-title" className="section-title">
          {t("missables.atRisk")} <span className="group-meta">{atRisk.length}</span>
        </h3>
        {atRisk.length === 0 ? (
          <p className="panel muted">{t("missables.noRisk")}</p>
        ) : (
          <ul className="loss-list">{atRisk.map((loss) => card(loss, false))}</ul>
        )}
      </section>

      <div className="loss-folds">
        {folded(t("missables.later"), later, false)}
        {folded(t("missables.lost"), lost, true)}
      </div>
    </section>
  );
}
