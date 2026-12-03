import { useI18n } from "../i18n";
import { useGameData } from "../state/GameDataContext";

export function HomePage() {
  const { t } = useI18n();
  const data = useGameData();
  return (
    <section>
      <h2>{t("app.tagline")}</h2>
      <p>{t("home.summary", { nodes: data.nodes.length, items: data.items.length })}</p>
      <p className="muted">{t("common.comingSoon")}</p>
    </section>
  );
}
