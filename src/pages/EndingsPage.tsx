import { useMemo } from "react";
import { ConditionView } from "../components/ConditionView";
import { LossCard } from "../components/LossCard";
import { LossList } from "../components/LossList";
import { CollapsibleGroup } from "../components/progress/CollapsibleGroup";
import { NodeRow } from "../components/progress/NodeRow";
import { RevealButton } from "../components/RevealButton";
import { useOpenGroups } from "../hooks/useOpenGroups";
import { useProgress } from "../hooks/useProgress";
import { useSpoilers } from "../hooks/useSpoilers";
import { useI18n, type MessageKey } from "../i18n";
import { collectConditionRefs } from "../model";
import { endingRisks, endingStatuses, type NextStep } from "../progress/endings";
import { useGameData } from "../state/GameDataContext";
import { useMark } from "../state/MarkContext";
import { useSave } from "../state/SaveContext";

export function EndingsPage() {
  const { t, l } = useI18n();
  const { nodes, npcs, endings } = useGameData();
  const { save, update } = useSave();
  const { progress } = useProgress();
  const { isHidden, nameOf, reveal } = useSpoilers();
  const { requestToggle } = useMark();
  const { isOpen, setOpen } = useOpenGroups("endings", "", () => undefined);
  const { completed, npcStates, targetEnding } = save;
  const { level } = save.player;

  const statuses = useMemo(
    () => endingStatuses(endings, nodes, npcs, { completed, npcStates, level }, targetEnding),
    [endings, nodes, npcs, completed, npcStates, level, targetEnding],
  );
  const chosen = statuses.find((s) => s.ending.id === targetEnding);
  const risks = useMemo(
    () => chosen && endingRisks(chosen.ending, nodes, npcs, { completed, npcStates, level }),
    [chosen, nodes, npcs, completed, npcStates, level],
  );

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const rows = (list: NextStep[]) => (
    <ul className="node-list">
      {list.map((item) => (
        <NodeRow
          key={item.id}
          node={byId.get(item.id)!}
          result={progress.nodes.get(item.id)!}
          onToggle={requestToggle}
          note={item.for && t(item.option ? "endings.forOption" : "endings.for", { name: nameOf(item.for) })}
        />
      ))}
    </ul>
  );
  const choose = (id: string | undefined) => {
    // Elegir un final lo revela.
    if (id) reveal(id);
    update((s) => ({ ...s, targetEnding: id }));
  };

  return (
    <section className="page endings-page" aria-labelledby="endings-title">
      <h2 id="endings-title" className="page-title">
        {t("nav.endings")}
      </h2>
      <p className="page-lead">{t("section.endings")}</p>

      <fieldset className="filter-group">
        <legend className="filter-label">{t("endings.choose")}</legend>
        <ul className="ending-options">
          {statuses.map(({ ending, state, done }) => (
            <li key={ending.id}>
              <label className="ending-card">
                <input
                  type="radio"
                  name="ending"
                  checked={ending.id === targetEnding}
                  onChange={() => choose(ending.id)}
                />
                <span className="ending-name">{nameOf(ending.id)}</span>
                <span className={`group-meta ending-state is-${state}`}>
                  {t(`endings.state.${state}` as MessageKey)} ·{" "}
                  {t("endings.steps", { done: done.length, total: ending.steps.length })}
                </span>
              </label>
              {isHidden(ending.id) && <RevealButton ids={[ending.id]} />}
            </li>
          ))}
        </ul>
      </fieldset>

      {!chosen || !risks ? (
        <p className="panel muted">{t("endings.none")}</p>
      ) : (
        <>
          <button type="button" className="link-button" onClick={() => choose(undefined)}>
            {t("endings.clear")}
          </button>

          <div aria-live="polite">
            {chosen.state === "done" && <p className="panel">{t("endings.done")}</p>}
            {chosen.block && (
              <section className="panel ending-blocked" aria-labelledby="blocked-title">
                <h3 id="blocked-title">{t("endings.blocked")}</h3>
                {chosen.block.because && <ConditionView condition={chosen.block.because} asReason />}
                {chosen.block.lost.length > 0 && (
                  <>
                    <p>{t("endings.lostSteps")}</p>
                    <LossList ids={chosen.block.lost} />
                  </>
                )}
              </section>
            )}
          </div>

          {chosen.next.length > 0 && (
            <section aria-labelledby="next-title">
              <h3 id="next-title" className="section-title">
                {t("endings.next")}
              </h3>
              {rows(chosen.next)}
            </section>
          )}

          {!chosen.block && risks.avoid.length + risks.losses.length > 0 && (
            <section aria-labelledby="risks-title">
              <h3 id="risks-title" className="section-title">
                {t("endings.risks")}
              </h3>
              <ul className="loss-list at-risk">
                {risks.avoid.map((rule, i) => {
                  const hidden = collectConditionRefs(rule.condition)
                    .map((r) => r.id)
                    .filter(isHidden);
                  return (
                    <li key={i} className="panel loss-card">
                      {hidden.length > 0 ? (
                        <>
                          <ConditionView condition={rule.condition} />
                          <RevealButton ids={hidden} all />
                        </>
                      ) : (
                        <>
                          <h4 className="loss-title">{l(rule.reason)}</h4>
                          <ConditionView condition={rule.condition} />
                        </>
                      )}
                      {rule.before && <p>{t("endings.before", { name: nameOf(rule.before) })}</p>}
                    </li>
                  );
                })}
                {risks.losses.map((loss) => (
                  <LossCard key={loss.key} loss={loss} />
                ))}
              </ul>
            </section>
          )}

          <div>
            <CollapsibleGroup
              title={t("endings.rest")}
              done={chosen.done.length}
              total={chosen.ending.steps.length}
              open={isOpen(chosen.ending.id)}
              onChange={(open) => setOpen([chosen.ending.id], open)}
            >
              {rows(
                chosen.ending.steps
                  .filter((id) => !chosen.next.some((step) => step.id === id))
                  .map((id) => ({ id })),
              )}
            </CollapsibleGroup>
          </div>
        </>
      )}
    </section>
  );
}
