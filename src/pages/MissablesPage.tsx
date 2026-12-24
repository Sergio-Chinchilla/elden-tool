import { useMemo } from "react";
import { LossCard } from "../components/LossCard";
import { useI18n } from "../i18n";
import { findMissables, mergeLosses, type MergedLoss } from "../progress/missables";
import { useGameData } from "../state/GameDataContext";
import { useSave } from "../state/SaveContext";

export function MissablesPage() {
  const { t } = useI18n();
  const { nodes, npcs } = useGameData();
  const { save } = useSave();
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

  const cards = (list: MergedLoss[], past = false) => (
    <ul className="loss-list">
      {list.map((loss) => (
        <LossCard key={loss.key} loss={loss} past={past} />
      ))}
    </ul>
  );

  const folded = (title: string, list: MergedLoss[], past: boolean) =>
    list.length > 0 && (
      <details className="progress-group">
        <summary>
          <h3>{title}</h3>
          <span className="group-meta">{list.length}</span>
        </summary>
        {cards(list, past)}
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
        {atRisk.length === 0 ? <p className="panel muted">{t("missables.noRisk")}</p> : cards(atRisk)}
      </section>

      <div className="loss-folds">
        {folded(t("missables.later"), later, false)}
        {folded(t("missables.lost"), lost, true)}
      </div>
    </section>
  );
}
