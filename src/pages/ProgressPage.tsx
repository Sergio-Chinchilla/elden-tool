import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { ChoiceChips } from "../components/ChoiceChips";
import { NodeRow } from "../components/progress/NodeRow";
import { PlayerPanel } from "../components/progress/PlayerPanel";
import { isSpoiler } from "../engine";
import { useProgress } from "../hooks/useProgress";
import { useI18n, type MessageKey } from "../i18n";
import { NPC_STATES, type NpcState } from "../model";
import {
  PROGRESS_TABS,
  STATUS_FILTERS,
  countDone,
  groupByRegion,
  type ProgressTab,
  type StatusFilter,
} from "../progress/groups";
import { useGameData } from "../state/GameDataContext";
import { useSave } from "../state/SaveContext";

const oneOf = <T extends string>(values: readonly T[], value: string | null, fallback: T): T =>
  values.find((v) => v === value) ?? fallback;

export function ProgressPage() {
  const { t, l } = useI18n();
  const { nodes, regions, npcs } = useGameData();
  const { save } = useSave();
  const { progress, tier, toggle, setNpcState } = useProgress();
  const [params, setParams] = useSearchParams();
  const tab = oneOf<ProgressTab>(PROGRESS_TABS, params.get("tab"), "zone");
  const status = oneOf<StatusFilter>(STATUS_FILTERS, params.get("status"), "all");
  const go = (next: { tab?: ProgressTab; status?: StatusFilter }) =>
    setParams({ tab, status, ...next }, { replace: true });

  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const groups = useMemo(
    () => groupByRegion(nodes, regions, progress, tab, status),
    [nodes, regions, progress, tab, status],
  );
  const hidden = (id: string) => save.settings.spoilerMode && isSpoiler(byId.get(id)!, progress, tier);
  const row = (id: string) => (
    <NodeRow
      key={id}
      node={byId.get(id)!}
      result={progress.nodes.get(id)!}
      hidden={hidden(id)}
      onToggle={toggle}
    />
  );
  const visible = (id: string) => status === "all" || progress.nodes.get(id)?.status === status;
  const quests = npcs.filter((npc) => npc.questSteps.some(visible));
  const empty = tab === "quest-step" ? quests.length === 0 : groups.length === 0;

  return (
    <section className="page progress-page" aria-labelledby="progress-title">
      <h2 id="progress-title" className="page-title">
        {t("nav.progress")}
      </h2>
      <p className="page-lead">{t("section.progress")}</p>

      <PlayerPanel />

      <ChoiceChips
        legend={t("progress.what")}
        value={tab}
        onChange={(next) => go({ tab: next })}
        options={PROGRESS_TABS.map((kind) => {
          const { done, total } = countDone(nodes, progress, kind);
          return { value: kind, label: `${t(`progress.tab.${kind}` as MessageKey)} ${done}/${total}` };
        })}
      />
      <ChoiceChips
        legend={t("progress.statusFilter")}
        value={status}
        onChange={(next) => go({ status: next })}
        options={STATUS_FILTERS.map((s) => ({ value: s, label: t(`progress.filter.${s}` as MessageKey) }))}
      />

      {empty && <p className="panel muted">{t("progress.empty")}</p>}

      {tab === "quest-step"
        ? quests.map((npc) => {
            const state = progress.npcs.get(npc.id) ?? "alive";
            return (
              <section key={npc.id} className="progress-group">
                <div className="progress-group-head">
                  <h3>{l(npc.name)}</h3>
                  <label className="field-inline field">
                    <span className="visually-hidden">{t("progress.npcState", { name: l(npc.name) })}</span>
                    <select value={state} onChange={(e) => setNpcState(npc.id, e.target.value as NpcState)}>
                      {NPC_STATES.map((s) => (
                        <option key={s} value={s}>
                          {t(`progress.npc.${s}` as MessageKey)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <ol className="node-list">{npc.questSteps.filter(visible).map(row)}</ol>
              </section>
            );
          })
        : groups.map(({ region, nodes: list }) => (
            <section key={region?.id ?? "?"} className="progress-group">
              <h3>{region ? l(region.name) : t("bosses.noRegion")}</h3>
              <ul className="node-list">{list.map((n) => row(n.id))}</ul>
            </section>
          ))}
    </section>
  );
}
