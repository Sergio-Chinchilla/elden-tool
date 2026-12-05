import { useI18n, type MessageKey } from "../i18n";

export function PlaceholderPage({
  titleKey,
  descriptionKey,
}: {
  titleKey: MessageKey;
  descriptionKey: MessageKey;
}) {
  const { t } = useI18n();
  return (
    <section className="page">
      <h2 className="page-title">{t(titleKey)}</h2>
      <p className="page-lead">{t(descriptionKey)}</p>
      <p className="panel muted">{t("common.comingSoon")}</p>
    </section>
  );
}
