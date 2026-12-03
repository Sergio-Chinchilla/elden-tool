import { NavLink, Outlet } from "react-router-dom";
import { useI18n, type MessageKey } from "../i18n";

const NAV: { to: string; key: MessageKey }[] = [
  { to: "/", key: "nav.home" },
  { to: "/progress", key: "nav.progress" },
  { to: "/route", key: "nav.route" },
  { to: "/bosses", key: "nav.bosses" },
  { to: "/endings", key: "nav.endings" },
  { to: "/missables", key: "nav.missables" },
  { to: "/builds", key: "nav.builds" },
  { to: "/settings", key: "nav.settings" },
];

export function Layout() {
  const { t } = useI18n();
  return (
    <div className="layout">
      <header className="header">
        <h1 className="brand">{t("app.title")}</h1>
        <nav aria-label="Principal">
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
      <main className="content">
        <Outlet />
      </main>
      <footer className="footer">
        <p>{t("footer.disclaimer")}</p>
        <p>{t("footer.credits")}</p>
      </footer>
    </div>
  );
}
