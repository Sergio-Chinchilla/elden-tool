import { useEffect, useRef, type ReactNode } from "react";
import { useI18n } from "../i18n";

interface Props {
  open: boolean;
  onClose: () => void;
  /** Botón de quitar filtros, junto al título. */
  clear: ReactNode;
  /** Texto del botón de abajo («Veure 12 resultats»). */
  showLabel: string;
  children: ReactNode;
}

/**
 * Ventana de filtros para pantallas estrechas. <dialog> nativo: atrapa el foco y se cierra con Escape.
 */
export function FilterDialog({ open, onClose, clear, showLabel, children }: Props) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className="filter-dialog" aria-labelledby="filters-dialog-title" onClose={onClose}>
      {open && (
        <>
          <div className="filter-panel-head">
            <h3 id="filters-dialog-title">{t("catalog.filters")}</h3>
            {clear}
            <button type="button" className="icon-button" onClick={onClose}>
              <span aria-hidden="true">✕</span>
              <span className="visually-hidden">{t("catalog.close")}</span>
            </button>
          </div>
          {children}
          <div className="filter-dialog-foot">
            <button type="button" className="button-primary" onClick={onClose}>
              {showLabel}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
