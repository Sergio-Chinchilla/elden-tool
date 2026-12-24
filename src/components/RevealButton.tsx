import type { MouseEvent } from "react";
import { useSpoilers } from "../hooks/useSpoilers";
import { useI18n } from "../i18n";

/** Botón «Mostra»: enseña los nombres ocultos por el modo sin spoilers. */
export function RevealButton({ ids, all = false }: { ids: string[]; all?: boolean }) {
  const { t } = useI18n();
  const { reveal } = useSpoilers();
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    // El botón desaparece al pulsarlo: el foco pasa a la casilla o al encabezado de su bloque.
    const block = event.currentTarget.closest("li, details, dialog, aside, section");
    block?.querySelector<HTMLElement>("input, summary, button:not(.link-button), a")?.focus();
    reveal(...ids);
  };
  return (
    <button type="button" className="link-button" onClick={onClick}>
      {t(all ? "spoiler.showNames" : "spoiler.show")}
    </button>
  );
}
