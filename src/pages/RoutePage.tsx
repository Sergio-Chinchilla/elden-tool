import { useMemo } from "react";
import { CollapsibleGroup } from "../components/progress/CollapsibleGroup";
import { NodeRow } from "../components/progress/NodeRow";
import { PlayerPanel } from "../components/progress/PlayerPanel";
import { RevealButton } from "../components/RevealButton";
import { useOpenGroups } from "../hooks/useOpenGroups";
import { useProgress } from "../hooks/useProgress";
import { useSpoilers } from "../hooks/useSpoilers";
import { useI18n, type MessageKey } from "../i18n";
import type { ProgressNode } from "../model";
import { levelGap, suggestRoute, type RouteZone } from "../progress/route";
import { useGameData } from "../state/GameDataContext";
import { useMark } from "../state/MarkContext";
import { useSave } from "../state/SaveContext";

export function RoutePage() {
  const { t } = useI18n();
  const { nodes } = useGameData();
  const { save } = useSave();
  const { progress } = useProgress();
  const { isHidden, nameOf } = useSpoilers();
  const { requestToggle } = useMark();
  const level = save.player.level;
  const { zones, locked } = useMemo(() => suggestRoute(nodes, progress, level), [nodes, progress, level]);
  // Todas plegadas: la primera zona ya se ve entera arriba.
  const { isOpen, setOpen } = useOpenGroups("route", "", () => undefined);
  const [first, ...rest] = zones;

  const row = (node: ProgressNode, label?: string) => (
    <NodeRow
      key={node.id}
      node={node}
      result={progress.nodes.get(node.id)!}
      onToggle={requestToggle}
      label={label}
    />
  );

  const advice = ({ zone }: RouteZone) => {
    const gap = levelGap(level, zone.recommendedLevel);
    if (gap === 0) return t("route.inRange");
    return t(gap < 0 ? "route.below" : "route.above", { count: Math.abs(gap) });
  };
  const range = ({ zone }: RouteZone) =>
    t("bosses.level", { min: zone.recommendedLevel[0], max: zone.recommendedLevel[1] });

  const contents = (entry: RouteZone) => (
    <>
      {isHidden(entry.zone.id) && <RevealButton ids={[entry.zone.id]} />}
      {progress.nodes.get(entry.zone.id)?.status !== "completed" && (
        <ul className="node-list">{row(entry.zone, t("route.reached"))}</ul>
      )}
      {(
        [
          ["route.bosses", entry.bosses],
          ["route.items", entry.items],
          ["route.steps", entry.steps],
        ] as [MessageKey, ProgressNode[]][]
      ).map(
        ([title, list]) =>
          list.length > 0 && (
            <div key={title} className={title === "route.bosses" ? "route-bosses" : undefined}>
              <h4>{t(title)}</h4>
              <ul className="node-list">{list.map((node) => row(node))}</ul>
            </div>
          ),
      )}
    </>
  );

  return (
    <section className="page route-page" aria-labelledby="route-title">
      <h2 id="route-title" className="page-title">
        {t("nav.route")}
      </h2>
      <p className="page-lead">{t("section.route")}</p>

      <PlayerPanel />

      {!first && <p className="panel muted">{t(locked.length > 0 ? "route.blocked" : "route.done")}</p>}

      {first && (
        <section className="panel route-next" aria-labelledby="route-next-title">
          <p className="eyebrow">{t("route.next")}</p>
          <h3 id="route-next-title">{nameOf(first.zone.id)}</h3>
          <p className="route-level" aria-live="polite">
            {range(first)} ·{" "}
            {levelGap(level, first.zone.recommendedLevel) < 0 ? (
              <strong>{advice(first)}</strong>
            ) : (
              advice(first)
            )}
          </p>
          {contents(first)}
        </section>
      )}

      {rest.length > 0 && (
        <div>
          <h3 className="section-title">{t("route.after")}</h3>
          {rest.map((entry) => (
            <CollapsibleGroup
              key={entry.zone.id}
              title={nameOf(entry.zone.id)}
              done={entry.done}
              total={entry.total}
              note={entry.distance === 0 ? range(entry) : advice(entry)}
              open={isOpen(entry.zone.id)}
              onChange={(open) => setOpen([entry.zone.id], open)}
            >
              {contents(entry)}
            </CollapsibleGroup>
          ))}
        </div>
      )}

      {locked.length > 0 && (
        <div>
          <h3 className="section-title">{t("route.locked")}</h3>
          <ul className="node-list">{locked.map((zone) => row(zone))}</ul>
        </div>
      )}
    </section>
  );
}
