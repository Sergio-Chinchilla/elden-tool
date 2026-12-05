import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

interface Props {
  /** Ruta de la ficha del objeto ("/spells/comet"). */
  to: string;
  name: string;
  /** Línea pequeña bajo el nombre (tipo, coste de PF…). */
  meta?: ReactNode;
  /** Foto del objeto. Si no hay, o no carga, se pinta el círculo por defecto. */
  imageSrc?: string;
  /** Etiqueta en la esquina (por ejemplo «DLC»). */
  badge?: string;
}

/**
 * Tarjeta de un objeto: foto (o círculo por defecto), nombre y enlace a su ficha.
 * Toda la tarjeta es un enlace, así que se puede pulsar en cualquier parte.
 */
export function ItemCard({ to, name, meta, imageSrc, badge }: Props) {
  const [failed, setFailed] = useState(false);
  const showImage = imageSrc && !failed;
  return (
    <li>
      <Link to={to} className="item-card">
        {badge && <span className="item-card-badge">{badge}</span>}
        <span className="item-card-media">
          {showImage ? (
            <img src={imageSrc} alt="" loading="lazy" onError={() => setFailed(true)} />
          ) : (
            <span className="item-card-placeholder" aria-hidden="true" />
          )}
        </span>
        <span className="item-card-name">{name}</span>
        {meta && <span className="item-card-meta">{meta}</span>}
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
