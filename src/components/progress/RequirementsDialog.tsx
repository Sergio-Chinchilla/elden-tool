import { useEffect, useRef } from "react";
import { isSpoiler } from "../../engine";
import type { MarkPlan } from "../../engine/mark";
import { useNameOf } from "../../hooks/useNameOf";
import { useProgress } from "../../hooks/useProgress";
import { useI18n } from "../../i18n";
import { useGameData } from "../../state/GameDataContext";
import { useSave } from "../../state/SaveContext";

interface Props {
  /** Nodo que se quiere marcar; undefined si no hay nada pendiente. */
  id: string | undefined;
  plan: MarkPlan | null;
  chosen: string[];
  onChoose: (chosen: string[]) => void;
  onAccept: () => void;
  onCancel: () => void;
}

/** Aviso antes de marcar algo que arrastra otros nodos. <dialog> nativo: atrapa el foco y Escape lo cierra. */
export function RequirementsDialog({ id, plan, chosen, onChoose, onAccept, onCancel }: Props) {
  const { t } = useI18n();
  const { nodes } = useGameData();
  const { save } = useSave();
  const { progress, tier } = useProgress();
  const nameOf = useNameOf();
  const ref = useRef<HTMLDialogElement>(null);
  const open = plan !== null;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    // Al cerrarlo, el navegador devuelve el foco a la casilla que lo abrió.
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const name = (nodeId: string) => {
    const node = nodes.find((n) => n.id === nodeId);
    return node && save.settings.spoilerMode && isSpoiler(node, progress, tier) ? "???" : nameOf(nodeId);
  };
  const alone = plan !== null && plan.added.length === 0 && plan.mark.length === 1;

  return (
    <dialog ref={ref} className="mark-dialog" aria-labelledby="mark-title" onClose={onCancel}>
      {plan && id && (
        <>
          <div className="mark-body">
            <h3 id="mark-title">{name(id)}</h3>
            {plan.choices.map((choice) => (
              <div key={choice.key}>
                <fieldset>
                  <legend>{t("mark.choose", { name: name(choice.node) })}</legend>
                  {choice.options.map((option) => (
                    <label key={option.key} className="node-check">
                      <input
                        type="checkbox"
                        checked={chosen.includes(option.key)}
                        onChange={(e) =>
                          onChoose(
                            e.target.checked
                              ? [...chosen, option.key]
                              : chosen.filter((k) => k !== option.key),
                          )
                        }
                      />
                      <span>{option.ids.map(name).join(" + ")}</span>
                    </label>
                  ))}
                </fieldset>
              </div>
            ))}
            <div aria-live="polite">
              {plan.added.length > 0 && (
                <>
                  <p>{t("mark.also")}</p>
                  <ul>
                    {plan.added.map((nodeId) => (
                      <li key={nodeId}>{name(nodeId)}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
          <div className="mark-actions">
            <button type="button" onClick={onCancel}>
              {t("mark.cancel")}
            </button>
            <button type="button" className="button-primary" onClick={onAccept}>
              {t(alone ? "mark.acceptOne" : "mark.acceptAll")}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
