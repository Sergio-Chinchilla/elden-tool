import { useState } from "react";
import type { GameImage as GameImageData } from "../model/common";
import { gameImageSrc } from "../media";

interface Props {
  image: GameImageData | undefined;
  /** Texto alternativo (normalmente el nombre traducido del registro). */
  alt: string;
  className?: string;
}

/** Muestra una imagen del juego; no pinta nada si no hay, si están desactivadas o si falla la carga. */
export function GameImage({ image, alt, className }: Props) {
  const [failed, setFailed] = useState(false);
  const src = gameImageSrc(image);
  if (!src || failed) return null;
  return <img src={src} alt={alt} className={className} loading="lazy" onError={() => setFailed(true)} />;
}
