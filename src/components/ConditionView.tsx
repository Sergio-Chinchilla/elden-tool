import { useSpoilers } from "../hooks/useSpoilers";
import { useI18n } from "../i18n";
import type { Condition } from "../model";
import { describeCondition, isGroup, type DescribedCondition } from "../progress/describe";

/**
 * Muestra una condición como lista: «Cal complir-les totes» / «N'hi ha prou amb una»
 * y debajo cada comprobación («Margit derrotat»). Los subgrupos se anidan.
 * Los nombres que el modo sin spoilers oculta salen como «???».
 */
export function ConditionView({ condition }: { condition: Condition }) {
  const { nameOf } = useSpoilers();
  return <ConditionList condition={describeCondition(condition, nameOf)} />;
}

function ConditionList({ condition }: { condition: DescribedCondition }) {
  const { t } = useI18n();
  return (
    <div className="condition">
      {condition.items.length > 1 && (
        <span className="condition-mode">{t(`condition.mode.${condition.mode}`)}</span>
      )}
      <ul>
        {condition.items.map((item, i) => (
          <li key={i}>{isGroup(item) ? <ConditionList condition={item} /> : t(item.key, item.params)}</li>
        ))}
      </ul>
    </div>
  );
}
