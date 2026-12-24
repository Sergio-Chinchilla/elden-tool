import { WEAPON_STATS } from "../../catalog/filter";
import { labelKey } from "../../catalog/labels";
import { useI18n } from "../../i18n";
import type { CatalogItem, Grade } from "../../model";

/** "FOR 10 · DES 12" (atributos en orden fijo). Se usa en las fichas. */
export function StatList({
  values,
}: {
  values: CatalogItem["requirements"] | NonNullable<CatalogItem["scaling"]>;
}) {
  const { t } = useI18n();
  const parts = WEAPON_STATS.filter((s) => values[s] !== undefined).map(
    (s) => `${t(labelKey("stat", s))} ${values[s]}`,
  );
  return <>{parts.length > 0 ? parts.join(" · ") : <span className="faint">—</span>}</>;
}

/**
 * Etiquetas de color para daño o acumulación de estados: «Màgic 87».
 * El color es solo una ayuda: el texto siempre dice el tipo.
 */
export function ValuePills({
  group,
  values,
}: {
  group: "damage" | "status";
  values: Record<string, number | undefined>;
}) {
  const { t } = useI18n();
  const entries = Object.entries(values).filter((entry): entry is [string, number] => (entry[1] ?? 0) > 0);
  if (entries.length === 0) return <span className="faint">—</span>;
  return (
    <span className="pills">
      {entries.map(([key, value]) => (
        <span key={key} className={`pill pill-${key}`}>
          {t(labelKey(group, key))} <strong>{value}</strong>
        </span>
      ))}
    </span>
  );
}

/** Letra de escalado con color según lo buena que es (S/A destacan, D/E se atenúan). */
export function GradeMark({ grade }: { grade: Grade | undefined }) {
  if (!grade || grade === "-") return null;
  return <span className={`grade grade-${grade.toLowerCase()}`}>{grade}</span>;
}
