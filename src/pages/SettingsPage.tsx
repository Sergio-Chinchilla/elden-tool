import { useMemo, useState, type ChangeEvent } from "react";
import { LANGUAGES, type Language } from "../model";
import { useI18n } from "../i18n";
import { exportFileName, parseSave } from "../storage/save";
import { useGameData } from "../state/GameDataContext";
import { useSave } from "../state/SaveContext";

const LANGUAGE_NAMES: Record<Language, string> = { ca: "Català", es: "Español", en: "English" };

export function SettingsPage() {
  const { t } = useI18n();
  const { save, update, replace, storageAvailable } = useSave();
  const data = useGameData();
  const [message, setMessage] = useState<string | null>(null);

  const knownIds = useMemo(
    () =>
      new Set([
        ...data.nodes.map((n) => n.id),
        ...data.npcs.map((n) => n.id),
        ...data.endings.map((e) => e.id),
        ...data.items.map((i) => i.id),
      ]),
    [data],
  );

  const exportSave = () => {
    const blob = new Blob([JSON.stringify(save, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = exportFileName();
    link.click();
    URL.revokeObjectURL(url);
  };

  const importSave = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    let raw: unknown;
    try {
      raw = JSON.parse(await file.text());
    } catch {
      setMessage(t("settings.importError"));
      return;
    }
    const result = parseSave(raw, knownIds);
    if (!result.ok) {
      setMessage(t("settings.importError"));
      return;
    }
    replace(result.save);
    setMessage(
      result.discardedIds.length > 0
        ? `${t("settings.importOk")} ${t("settings.importUnknownIds", { count: result.discardedIds.length })}`
        : t("settings.importOk"),
    );
  };

  return (
    <section className="page stack">
      <h2 className="page-title">{t("nav.settings")}</h2>

      {!storageAvailable && <p role="alert">{t("settings.storageUnavailable")}</p>}

      <label className="field">
        {t("settings.language")}
        <select
          value={save.settings.language}
          onChange={(e) =>
            update((s) => ({ ...s, settings: { ...s.settings, language: e.target.value as Language } }))
          }
        >
          {LANGUAGES.map((lang) => (
            <option key={lang} value={lang}>
              {LANGUAGE_NAMES[lang]}
            </option>
          ))}
        </select>
      </label>

      <label className="field field-inline">
        <input
          type="checkbox"
          checked={save.settings.spoilerMode}
          onChange={(e) =>
            update((s) => ({ ...s, settings: { ...s.settings, spoilerMode: e.target.checked } }))
          }
        />
        {t("settings.spoilerMode")}
      </label>

      <div className="row">
        <button type="button" onClick={exportSave}>
          {t("settings.export")}
        </button>
        <label className="button">
          {t("settings.import")}
          <input
            type="file"
            accept="application/json,.json"
            className="visually-hidden"
            onChange={importSave}
          />
        </label>
      </div>

      {message && <p aria-live="polite">{message}</p>}
    </section>
  );
}
