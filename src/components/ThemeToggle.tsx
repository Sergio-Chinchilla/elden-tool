import { useI18n } from "../i18n";
import { useTheme } from "../hooks/useTheme";

/** Botón noche/día, arriba a la derecha. El icono resaltado es el modo actual. */
export function ThemeToggle() {
  const { t } = useI18n();
  const [theme, toggle] = useTheme();
  return (
    <button
      type="button"
      className="theme-toggle"
      data-theme-active={theme}
      onClick={toggle}
      aria-label={t(theme === "dark" ? "theme.toLight" : "theme.toDark")}
      title={t(theme === "dark" ? "theme.toLight" : "theme.toDark")}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="theme-moon">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" fill="currentColor" />
      </svg>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="theme-sun">
        <circle cx="12" cy="12" r="4.5" fill="currentColor" />
        <path
          d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
