import { Link } from "react-router-dom";
import { HomeSummary } from "../components/HomeSummary";
import { useI18n } from "../i18n";
import { SECTIONS } from "../sections";
import { useGameData } from "../state/GameDataContext";

export function HomePage() {
  const { t } = useI18n();
  const data = useGameData();
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-ring" aria-hidden="true" />
        <p className="eyebrow">{t("home.eyebrow")}</p>
        <h2 id="hero-title" className="hero-title">
          {t("app.tagline")}
        </h2>
        <p className="hero-lead">
          {t("home.summary", { nodes: data.nodes.length, items: data.items.length })}
        </p>
        <div className="row hero-actions">
          <Link className="button button-primary" to="/progress">
            {t("home.ctaProgress")}
          </Link>
          <Link className="button" to="/route">
            {t("home.ctaRoute")}
          </Link>
        </div>
      </section>

      <HomeSummary />

      <section aria-labelledby="sections-title">
        <h2 id="sections-title" className="section-title">
          {t("home.sectionsTitle")}
        </h2>
        <ul className="cards">
          {SECTIONS.map(({ path, titleKey, descriptionKey }) => (
            <li key={path}>
              <Link className="card" to={`/${path}`}>
                <h3 className="card-title">{t(titleKey)}</h3>
                <p>{t(descriptionKey)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
