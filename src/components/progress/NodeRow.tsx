import type { NodeResult } from "../../engine";
import { useNameOf } from "../../hooks/useNameOf";
import { useI18n, type MessageKey } from "../../i18n";
import type { ProgressNode } from "../../model";
import { describeCondition } from "../../progress/describe";
import { ConditionView } from "../ConditionView";

interface Props {
  node: ProgressNode;
  result: NodeResult;
  /** true: el modo sin spoilers oculta el nombre. */
  hidden: boolean;
  onToggle: (id: string, done: boolean) => void;
}

/** Una línea de «Progreso»: casilla, nombre, estado y el motivo si está bloqueado o perdido. */
export function NodeRow({ node, result, hidden, onToggle }: Props) {
  const { t, l } = useI18n();
  const nameOf = useNameOf();
  const name = hidden ? "???" : l(node.name);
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
        />
        <span>{name}</span>
      </label>
      <span className={`node-status status-${result.status}`}>
        {t((deduced ? "progress.status.deduced" : `progress.status.${result.status}`) as MessageKey)}
      </span>
      {!hidden && (
        <div className="node-why">
          {deduced && <p>{t("progress.deducedFrom", { name: nameOf(result.deducedFrom!) })}</p>}
          {result.lostNpc && <p>{t("progress.lostNpc", { name: nameOf(result.lostNpc) })}</p>}
          {result.because && (
            <>
              <p>{t(result.status === "lost" ? "progress.lostBecause" : "progress.lockedBecause")}</p>
              <ConditionView condition={describeCondition(result.because, nameOf)} />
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
