import { NavLink, Outlet } from "react-router-dom";
import { useI18n, type MessageKey } from "../i18n";
import { APP_AUTHOR, APP_VERSION } from "../appInfo";
import { TAKEDOWN_URL } from "../media";
import { SECTIONS } from "../sections";
import { ThemeToggle } from "./ThemeToggle";

const NAV: { to: string; key: MessageKey }[] = [
  { to: "/", key: "nav.home" },
  ...SECTIONS.map(({ path, titleKey }) => ({ to: `/${path}`, key: titleKey })),
  { to: "/settings", key: "nav.settings" },
];

export function Layout() {
  const { t } = useI18n();
  return (
    <div className="layout">
      <a
        className="skip-link"
        href="#content"
        // HashRouter usa el # para las rutas: movemos el foco a mano en vez de navegar.
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("content")?.focus();
        }}
      >
        {t("nav.skip")}
      </a>
      <header className="header">
        <div className="header-top">
          <h1 className="brand">
            <NavLink to="/" className="brand-link">
              <span className="brand-mark" aria-hidden="true" />
              {t("app.title")}
            </NavLink>
          </h1>
          <ThemeToggle />
        </div>
        <nav aria-label={t("nav.label")}>
          <ul className="nav">
            {NAV.map(({ to, key }) => (
              <li key={to}>
                <NavLink to={to} end={to === "/"}>
                  {t(key)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="content" className="content" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="footer">
        <p>{t("footer.disclaimer")}</p>
        <p>{t("footer.credits")}</p>
        <p className="footer-meta">
          {t("footer.authorLabel")}{" "}
          <a href={APP_AUTHOR.url} target="_blank" rel="noopener noreferrer">
            {APP_AUTHOR.name}
          </a>
          {" · "}
          {t("footer.version", { version: APP_VERSION })}
        </p>
        <p>
          {t("footer.images")} <a href={TAKEDOWN_URL}>{t("footer.takedown")}</a>
        </p>
      </footer>
    </div>
  );
}
