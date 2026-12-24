import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChoiceChips } from "../components/ChoiceChips";
import { CollapsibleGroup } from "../components/progress/CollapsibleGroup";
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
  countIds,
  groupByRegion,
  type ProgressTab,
  type StatusFilter,
} from "../progress/groups";
import { readOpen, writeOpen } from "../progress/openGroups";
import { useGameData } from "../state/GameDataContext";
import { useMark } from "../state/MarkContext";
import { useSave } from "../state/SaveContext";

const oneOf = <T extends string>(values: readonly T[], value: string | null, fallback: T): T =>
  values.find((v) => v === value) ?? fallback;

export function ProgressPage() {
  const { t, l } = useI18n();
  const { nodes, regions, npcs } = useGameData();
  const { save } = useSave();
  const { progress, tier, setNpcState } = useProgress();
  const { requestToggle } = useMark();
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
      onToggle={requestToggle}
    />
  );
  const visible = (id: string) => status === "all" || progress.nodes.get(id)?.status === status;
  const quests = npcs.filter((npc) => npc.questSteps.some(visible));
  const empty = tab === "quest-step" ? quests.length === 0 : groups.length === 0;

  // Primer grupo con algo disponible: se fija al entrar en la pestaña, para que al marcar no se cierre
  // solo el grupo en el que se está trabajando.
  const findFirst = () => {
    if (tab === "quest-step") return npcs.find((npc) => countIds(npc.questSteps, progress).available > 0)?.id;
    const found = groupByRegion(nodes, regions, progress, tab, "all").find((g) => g.count.available > 0);
    return found && (found.region?.id ?? "?");
  };
  const [first, setFirst] = useState(() => ({ tab, id: findFirst() }));
  if (first.tab !== tab) setFirst({ tab, id: findFirst() });

  // Lo que se ha abierto o cerrado. Con un filtro de estado no se lee ni se guarda el recuerdo.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const stateKey = (group: string) => `${tab}:${status}:${group}`;
  const isOpen = (group: string) =>
    toggled[stateKey(group)] ?? (status !== "all" || (readOpen(tab, group) ?? group === first.id));
  const setOpen = (ids: string[], open: boolean) => {
    if (status === "all") ids.forEach((group) => writeOpen(tab, group, open));
    setToggled((t) => ({ ...t, ...Object.fromEntries(ids.map((group) => [stateKey(group), open])) }));
  };
  const groupIds =
    tab === "quest-step" ? quests.map((npc) => npc.id) : groups.map((g) => g.region?.id ?? "?");
  const allOpen = groupIds.every(isOpen);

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

      {!empty && (
        <div className="groups-toolbar">
          <button type="button" onClick={() => setOpen(groupIds, !allOpen)}>
            {t(allOpen ? "progress.collapseAll" : "progress.expandAll")}
          </button>
        </div>
      )}

      {tab === "quest-step"
        ? quests.map((npc) => {
            const state = progress.npcs.get(npc.id) ?? "alive";
            const count = countIds(npc.questSteps, progress);
            return (
              <CollapsibleGroup
                key={npc.id}
                title={l(npc.name)}
                done={count.done}
                total={count.total}
                note={state === "alive" ? undefined : t(`progress.npc.${state}` as MessageKey)}
                open={isOpen(npc.id)}
                onChange={(open) => setOpen([npc.id], open)}
              >
                <label className="field-inline field npc-state">
                  <span className="visually-hidden">{t("progress.npcState", { name: l(npc.name) })}</span>
                  <select value={state} onChange={(e) => setNpcState(npc.id, e.target.value as NpcState)}>
                    {NPC_STATES.map((s) => (
                      <option key={s} value={s}>
                        {t(`progress.npc.${s}` as MessageKey)}
                      </option>
                    ))}
                  </select>
                </label>
                <ol className="node-list">{npc.questSteps.filter(visible).map(row)}</ol>
              </CollapsibleGroup>
            );
          })
        : groups.map(({ region, nodes: list, count }) => {
            const id = region?.id ?? "?";
            return (
              <CollapsibleGroup
                key={`${tab}:${id}`}
                title={region ? l(region.name) : t("bosses.noRegion")}
                done={count.done}
                total={count.total}
                open={isOpen(id)}
                onChange={(open) => setOpen([id], open)}
              >
                <ul className="node-list">{list.map((n) => row(n.id))}</ul>
              </CollapsibleGroup>
            );
          })}
    </section>
  );
}
