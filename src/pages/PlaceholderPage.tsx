import { useI18n, type MessageKey } from "../i18n";

export function PlaceholderPage({ titleKey }: { titleKey: MessageKey }) {
  const { t } = useI18n();
  return (
    <section>
      <h2>{t(titleKey)}</h2>
      <p className="muted">{t("common.comingSoon")}</p>
    </section>
  );
}
