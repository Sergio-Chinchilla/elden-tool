import { useEffect, useState } from "react";

export type Theme = "dark" | "light";

const KEY = "elden-tool:theme";

/** Tema guardado; por defecto, noche. localStorage puede fallar (modo privado), de ahí el try/catch. */
function readTheme(): Theme {
  try {
    return localStorage.getItem(KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

/** Pone el tema en <html data-theme="…">: el CSS cambia las variables de color según ese atributo. */
export function initTheme(): void {
  document.documentElement.dataset.theme = readTheme();
}

/** Tema actual y función para alternarlo (noche ↔ día). Se recuerda entre visitas. */
export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(readTheme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      /* sin almacenamiento: el tema solo dura esta visita */
    }
  }, [theme]);
  return [theme, () => setTheme((current) => (current === "dark" ? "light" : "dark"))];
}
