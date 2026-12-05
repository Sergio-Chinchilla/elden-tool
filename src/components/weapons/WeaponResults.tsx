import { Link } from "react-router-dom";
import { WEAPON_STATS } from "../../catalog/filter";
import { labelKey } from "../../catalog/labels";
import { useI18n } from "../../i18n";
import type { CatalogItem } from "../../model";
import { GradeMark, ValuePills } from "./values";

interface Props {
  items: CatalogItem[];
  /** Filtros actuales (texto de la URL), para volver a ellos desde la ficha. */
  from: string;
}

/**
 * Resultados. En pantalla ancha es una tabla; en el móvil cada fila se convierte en una tarjeta (solo CSS).
 * Requisito y escalado van juntos en una columna por atributo: «INT 48 B».
 */
export function WeaponResults({ items, from }: Props) {
  const { t, n } = useI18n();
  return (
    <table className="weapon-table">
      <caption className="visually-hidden">{t("catalog.tableCaption")}</caption>
      <thead>
        <tr>
          <th scope="col">{t("catalog.col.name")}</th>
          {WEAPON_STATS.map((s) => (
            <th key={s} scope="col" className="col-stat">
              <abbr title={t("catalog.col.statHint")}>{t(labelKey("stat", s))}</abbr>
            </th>
          ))}
          <th scope="col">{t("catalog.col.damage")}</th>
          <th scope="col">{t("catalog.col.status")}</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id}>
            <th scope="row" className="cell-name">
              <Link to={`/weapons/${item.id}`} state={{ from }}>
                {n(item.name)}
              </Link>
              {item.dlc === "sote" && <span className="badge">{t("catalog.dlcBadge")}</span>}
              <span className="cell-sub">
                {item.subtype ? t(labelKey("subtype", item.subtype)) : t(labelKey("category", item.category))}
                {" · "}
                {t(labelKey("upgrade", item.upgrade ?? "none"))}
              </span>
            </th>
            {WEAPON_STATS.map((s) => {
              const req = item.requirements[s];
              const grade = item.scaling?.[s];
              const label = t(labelKey("stat", s));
              return (
                <td key={s} className="cell-stat" data-label={label}>
                  {req === undefined && !grade ? (
                    <span className="faint" aria-label={t("catalog.statNone", { stat: label })}>
                      —
                    </span>
                  ) : (
                    <>
                      <span className="req">{req ?? 0}</span>
                      <GradeMark grade={grade} />
                    </>
                  )}
                </td>
              );
            })}
            <td className="cell-damage">
              <ValuePills group="damage" values={item.baseDamage ?? {}} />
            </td>
            <td className="cell-status">
              <ValuePills group="status" values={item.statusBuildup ?? {}} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
