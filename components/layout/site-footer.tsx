import { useTranslations } from "next-intl";

export function SiteFooter() {
  const t = useTranslations("landing.footer");
  const tApp = useTranslations("app");
  const year = new Date().getFullYear();

  return (
    <footer className="border-t bg-secondary/40">
      <div className="mx-auto max-w-7xl px-4 py-8 text-sm text-muted-foreground">
        <p className="font-semibold text-foreground">{tApp("name")}</p>
        <p className="mt-1">
          &copy; {year} {tApp("name")}. {t("rights")}
        </p>
        <p className="mt-2 max-w-3xl text-xs leading-relaxed">{t("disclaimer")}</p>
      </div>
    </footer>
  );
}
