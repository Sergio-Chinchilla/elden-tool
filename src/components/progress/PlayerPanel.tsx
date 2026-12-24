import { useI18n } from "../../i18n";
import { labelKey } from "../../catalog/labels";
import { STATS, type Player, type Stat } from "../../model";
import { useSave } from "../../state/SaveContext";

const clamp = (text: string, max: number) => Math.min(max, Math.max(1, Math.round(Number(text) || 1)));

/** Nivel y atributos del personaje. Se usan en los requisitos de nivel y en el constructor de builds. */
export function PlayerPanel() {
  const { t } = useI18n();
  const { save, update } = useSave();
  const { player } = save;
  const set = (change: Partial<Player>) => update((s) => ({ ...s, player: { ...s.player, ...change } }));
  const setStat = (stat: Stat, text: string) => {
    const stats = { ...player.stats };
    if (text === "") delete stats[stat];
    else stats[stat] = clamp(text, 99);
    set({ stats });
  };
  return (
    <details className="panel player-panel">
      <summary>{t("progress.player", { level: player.level })}</summary>
      <div className="player-fields">
        <label className="field">
          {t("progress.level")}
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={713}
            value={player.level}
            onFocus={(e) => e.target.select()}
            onChange={(e) => set({ level: clamp(e.target.value, 713) })}
          />
        </label>
        {STATS.map((stat) => (
          <label key={stat} className="field">
            {t(labelKey("stat", stat))}
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={99}
              value={player.stats[stat] ?? ""}
              onChange={(e) => setStat(stat, e.target.value)}
            />
          </label>
        ))}
      </div>
    </details>
  );
}
