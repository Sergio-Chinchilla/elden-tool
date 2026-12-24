import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { GameImage as GameImageData } from "../model/common";
import { GameImage } from "./GameImage";

interface Props {
  /** Ruta de la ficha del objeto ("/spells/comet"). */
  to: string;
  name: string;
  /** Línea pequeña bajo el nombre (tipo, coste de PF…). */
  meta?: ReactNode;
  /** Foto del objeto. Si no hay, o no carga, se pinta el aro. */
  image?: GameImageData;
  /** Etiqueta junto al dato (por ejemplo «DLC»). */
  badge?: string;
}

/**
 * Fila de un objeto: hueco con la foto (o el aro por defecto) y, al lado, nombre y dato.
 * Toda la fila es un enlace, así que se puede pulsar en cualquier parte.
 */
export function ItemCard({ to, name, meta, image, badge }: Props) {
  return (
    <li>
      <Link to={to} className="item-card">
        <GameImage image={image} />
        <span className="item-card-body">
          <span className="item-card-name">{name}</span>
          {(meta || badge) && (
            <span className="item-card-meta">
              {meta}
              {badge && <span className="item-card-badge">{badge}</span>}
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}

/** Rejilla de tarjetas: se adapta al ancho (de 1 columna en el móvil a 4–5 en escritorio). */
export function ItemCardList({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <ul className="item-cards" aria-label={label}>
      {children}
    </ul>
  );
}
