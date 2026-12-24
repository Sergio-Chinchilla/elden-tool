import { useMemo, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useProgress } from "../hooks/useProgress";
import { useSpoilers } from "../hooks/useSpoilers";
import { useI18n, type MessageKey } from "../i18n";
import { bossProgress } from "../progress/bosses";
import { endingStatuses } from "../progress/endings";
import { findMissables } from "../progress/missables";
import { suggestRoute } from "../progress/route";
import { useGameData } from "../state/GameDataContext";
import { useSave } from "../state/SaveContext";

/** Resumen de la partida en la portada; solo si hay algo marcado. */
export function HomeSummary() {
  const { save } = useSave();
  // Sin nada marcado ni final elegido no se calcula nada y la portada queda como siempre.
  return save.completed.length > 0 || save.targetEnding ? <Summary /> : null;
}

function Summary() {
  const { t } = useI18n();
  const { nodes, npcs, endings } = useGameData();
  const { save } = useSave();
  const { progress, done } = useProgress();
  const { nameOf } = useSpoilers();
  const { completed, npcStates, targetEnding } = save;
  const { level } = save.player;
  const next = useMemo(() => suggestRoute(nodes, progress, level).zones[0], [nodes, progress, level]);
  const risks = useMemo(() => {
    const { atRisk } = findMissables(nodes, npcs, { completed, npcStates, level });
    return new Set(atRisk.flatMap((loss) => loss.ids)).size;
  }, [nodes, npcs, completed, npcStates, level]);
  const bosses = bossProgress(nodes, done);
  const ending = useMemo(
    () =>
      endingStatuses(endings, nodes, npcs, { completed, npcStates, level }, targetEnding).find(
        (s) => s.ending.id === targetEnding,
      ),
    [endings, nodes, npcs, completed, npcStates, level, targetEnding],
  );
  // El siguiente paso que se puede hacer; si no hay, el primero que falta.
  const step = ending?.next[0]?.id ?? ending?.pending[0];

  const stat = (label: string, value: ReactNode) => (
    <li>
      <span className="stat-label">{label}</span>
      {value}
    </li>
  );

  return (
    <section aria-labelledby="summary-title">
      <h2 id="summary-title" className="section-title">
        {t("home.game")}
      </h2>
      <ul className="home-stats">
        {stat(t("progress.level"), <span className="stat-value">{level}</span>)}
        {stat(
          t("route.next"),
          next ? (
            <Link className="stat-value" to="/route">
              {nameOf(next.zone.id)}
            </Link>
          ) : (
            <span className="stat-value">—</span>
          ),
        )}
        {stat(
          t("nav.bosses"),
          <>
            <span className="stat-value">
              {t("home.bossCount", { defeated: bosses.defeated, total: bosses.total })}
            </span>
            <span className="bosses-progress">
              <progress max={Math.max(bosses.total, 1)} value={bosses.defeated} aria-hidden="true" />
            </span>
          </>,
        )}
        {stat(
          t("home.atRisk"),
          risks > 0 ? (
            <Link className="stat-value" to="/missables" aria-label={t("home.risks", { count: risks })}>
              {risks}
            </Link>
          ) : (
            <span className="stat-value">{t("home.noRisk")}</span>
          ),
        )}
      </ul>
      {ending && (
        <p className="home-ending">
          <span className="stat-label">{t("home.ending")}</span>{" "}
          <Link to="/endings">{nameOf(ending.ending.id)}</Link>
          {" · "}
          {ending.state !== "open" || !step
            ? t(`endings.state.${ending.state}` as MessageKey)
            : t("home.nextStep", { name: nameOf(step) })}
        </p>
      )}
    </section>
  );
}
