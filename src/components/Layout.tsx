import { useEffect, useRef } from "react";
import { NavLink, Outlet, useLocation, useNavigationType } from "react-router-dom";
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
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const navRef = useRef<HTMLUListElement>(null);
  const lastPath = useRef(pathname);

  // Al entrar en otra ruta con un enlace, arriba del todo; con atrás/adelante se respeta la posición.
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    if (navigationType !== "POP") window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  // En el móvil el menú se desplaza en horizontal: si el enlace activo no se ve entero, lo centra.
  // Solo se mueve la lista (scrollIntoView movería también la página).
  useEffect(() => {
    const list = navRef.current;
    const link = list?.querySelector("a.active");
    if (!list || !link) return;
    const listBox = list.getBoundingClientRect();
    const linkBox = link.getBoundingClientRect();
    // El 15 % derecho de la lista va difuminado (styles.css): ahí no se considera visible.
    const visibleRight = listBox.left + list.clientWidth * 0.85;
    if (linkBox.left >= listBox.left - 1 && linkBox.right <= visibleRight + 1) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({
      left: list.scrollLeft + linkBox.left - listBox.left - (list.clientWidth - linkBox.width) / 2,
      behavior: still ? "auto" : "smooth",
    });
  }, [pathname]);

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
          <ul className="nav" ref={navRef}>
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
