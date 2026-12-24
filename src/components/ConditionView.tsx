import { useSpoilers } from "../hooks/useSpoilers";
import { useI18n } from "../i18n";
import type { Condition } from "../model";
import { describeCondition, isGroup, type DescribedCondition } from "../progress/describe";

/**
 * Muestra una condición como lista: «Cal complir-les totes» / «N'hi ha prou amb una»
 * y debajo cada comprobación («Margit derrotat»). Los subgrupos se anidan.
 * Con `asReason` cuenta por qué ha pasado algo, no qué hay que hacer: no lleva esas frases.
 * Los nombres que el modo sin spoilers oculta salen como «???».
 */
export function ConditionView({ condition, asReason }: { condition: Condition; asReason?: boolean }) {
  const { nameOf, countOf } = useSpoilers();
  return <ConditionList condition={describeCondition(condition, nameOf, countOf)} asReason={asReason} />;
}

function ConditionList({ condition, asReason }: { condition: DescribedCondition; asReason?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="condition">
      {condition.items.length > 1 && !asReason && (
        <span className="condition-mode">{t(`condition.mode.${condition.mode}`)}</span>
      )}
      <ul>
        {condition.items.map((item, i) => (
          <li key={i}>
            {isGroup(item) ? (
              <ConditionList condition={item} asReason={asReason} />
            ) : (
              t(item.key, item.params)
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
