import { useSyncExternalStore } from "react";

/**
 * true mientras la pantalla cumpla la media query (por ejemplo "(min-width: 64rem)").
 * Se vuelve a pintar el componente cuando cambia (al girar el móvil o cambiar el tamaño de la ventana).
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
