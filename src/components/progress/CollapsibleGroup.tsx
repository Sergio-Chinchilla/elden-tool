import type { ReactNode } from "react";

interface Props {
  title: string;
  done: number;
  total: number;
  /** Texto extra junto al recuento (estado del NPC). */
  note?: string;
  open: boolean;
  onChange: (open: boolean) => void;
  children: ReactNode;
}

/** Grupo plegable de «Progreso»: <details> nativo, con el título y «hechos/total» a la vista. */
export function CollapsibleGroup({ title, done, total, note, open, onChange, children }: Props) {
  return (
    <details className="progress-group" open={open}>
      <summary
        // Se gobierna desde React: así solo se recuerda lo que pulsa el usuario (también con teclado).
        onClick={(event) => {
          event.preventDefault();
          onChange(!open);
        }}
      >
        <h3>{title}</h3>
        {note && <span className="group-meta">{note}</span>}
        <span className="group-meta">
          {done}/{total}
        </span>
      </summary>
      {children}
    </details>
  );
}
