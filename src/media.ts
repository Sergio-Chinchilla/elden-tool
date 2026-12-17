import type { GameImage } from "./model/common";

/**
 * Interruptor general de las imágenes del juego.
 * Ponerlo a false oculta todas las imágenes de la web sin tocar los datos
 * (primer paso si llega una petición de retirada). Ver LICENSE-IMAGES.md.
 */
export const GAME_IMAGES_ENABLED = true;

/** Formulario de GitHub para pedir la retirada de contenido. */
export const TAKEDOWN_URL =
  "https://github.com/Sergio-Chinchilla/elden-tool/issues/new?template=retirada-de-contenido.yml";

/** Ruta de la imagen a mostrar, o undefined si no hay imagen o están desactivadas. */
export function gameImageSrc(
  image: GameImage | undefined,
  enabled = GAME_IMAGES_ENABLED,
): string | undefined {
  if (!enabled || !image) return undefined;
  return image.src;
}
