import { useState } from "react";
import type { GameImage as GameImageData } from "../model/common";
import { gameImageSrc } from "../media";

interface Props {
  image: GameImageData | undefined;
  /** Clase extra del hueco (su tamaño). */
  className?: string;
}

/**
 * Hueco cuadrado con la foto del juego o, si no hay, está desactivada o falla la carga, el aro.
 * La foto es decorativa (alt vacío): el nombre va escrito al lado.
 */
export function GameImage({ image, className }: Props) {
  // Se guarda la ruta que falló: así un fallo no oculta la foto de la siguiente ficha.
  const [failedSrc, setFailedSrc] = useState<string>();
  const src = gameImageSrc(image);
  return (
    <span className={className ? `game-slot ${className}` : "game-slot"}>
      {src && src !== failedSrc ? (
        <img src={src} alt="" loading="lazy" onError={() => setFailedSrc(src)} />
      ) : (
        <span className="game-slot-ring" aria-hidden="true" />
      )}
    </span>
  );
}
