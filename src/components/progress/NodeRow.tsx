import type { NodeResult } from "../../engine";
import { useSpoilers } from "../../hooks/useSpoilers";
import { useI18n, type MessageKey } from "../../i18n";
import type { ProgressNode } from "../../model";
import { ConditionView } from "../ConditionView";
import { RevealButton } from "../RevealButton";

interface Props {
  node: ProgressNode;
  result: NodeResult;
  onToggle: (id: string, done: boolean) => void;
  /** Texto de la casilla en lugar del nombre; el nombre queda en su aria-label. */
  label?: string;
  /** Línea extra bajo el nombre («Per a: …»). */
  note?: string;
}

/** Una línea de «Progreso»: casilla, nombre, estado y el motivo si está bloqueado o perdido. */
export function NodeRow({ node, result, onToggle, label, note }: Props) {
  const { t, l } = useI18n();
  const { isHidden, nameOf } = useSpoilers();
  const hidden = isHidden(node.id);
  const name = nameOf(node.id);
  const deduced = result.deducedFrom !== undefined;

  return (
    <li className={`node-row is-${result.status}`}>
      <label className="node-check">
        <input
          type="checkbox"
          checked={result.status === "completed"}
          // Lo deducido no se puede desmarcar aquí: hay que desmarcar aquello de lo que se deduce.
          disabled={deduced}
          onChange={(e) => onToggle(node.id, e.target.checked)}
          aria-label={label && `${label}: ${name}`}
        />
        <span>{label ?? name}</span>
      </label>
      <span className={`node-status status-${result.status}`}>
        {t((deduced ? "progress.status.deduced" : `progress.status.${result.status}`) as MessageKey)}
      </span>
      {note && <p className="node-why">{note}</p>}
      {hidden ? (
        <div className="node-why">
          <RevealButton ids={[node.id]} />
        </div>
      ) : (
        <div className="node-why">
          {deduced && <p>{t("progress.deducedFrom", { name: nameOf(result.deducedFrom!) })}</p>}
          {result.lostNpc && <p>{t("progress.lostNpc", { name: nameOf(result.lostNpc) })}</p>}
          {result.because && (
            <>
              <p>{t(result.status === "lost" ? "progress.lostBecause" : "progress.lockedBecause")}</p>
              <ConditionView condition={result.because} />
            </>
          )}
          {node.kind === "quest-step" && node.notes && result.status === "available" && (
            <p>{l(node.notes)}</p>
          )}
        </div>
      )}
    </li>
  );
}
