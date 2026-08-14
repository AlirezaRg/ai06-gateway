import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Calculator,
  ClipboardList,
  Wallet,
  Wrench,
  FileSearch,
  ArrowRight,
  Scale,
} from "lucide-react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "app" });
  return {
    title: t("name"),
    description: t("tagline"),
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const t = await getTranslations("landing");

  const features = [
    { key: "rera", icon: Calculator, href: "/calculator" },
    { key: "ejari", icon: ClipboardList, href: "/ejari" },
    { key: "cheques", icon: Wallet, href: "/cheques" },
    { key: "maintenance", icon: Wrench, href: "/maintenance" },
    { key: "contract", icon: FileSearch, href: "/contract-review" },
  ] as const;

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary/5 to-background">
        <div className="mx-auto max-w-5xl px-4 py-20 text-center sm:py-28">
          <Badge variant="secondary" className="mb-6">
            {t("hero.badge")}
          </Badge>
          <h1 className="text-balance text-4xl font-extrabold tracking-tight sm:text-6xl">
            {t("hero.title")}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-balance text-lg text-muted-foreground">
            {t("hero.subtitle")}
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="gap-2">
              <Link href="/calculator">
                {t("hero.cta")}
                <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="#features">{t("hero.ctaSecondary")}</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Journey / features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t("journey.title")}
          </h2>
          <p className="mt-4 text-muted-foreground">{t("journey.subtitle")}</p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ key, icon: Icon, href }) => (
            <Link key={key} href={href} className="group">
              <Card className="h-full transition-all hover:border-primary hover:shadow-md">
                <CardContent className="flex flex-col gap-3 pt-2">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-semibold">
                    {t(`features.${key}.title`)}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {t(`features.${key}.description`)}
                  </p>
                  <span className="mt-auto flex items-center gap-1 text-sm font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                    <ArrowRight className="size-3.5 rtl:rotate-180" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Trust section */}
      <section className="bg-secondary/40 py-16">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-4 px-4 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Scale className="size-6" aria-hidden="true" />
          </div>
          <h2 className="text-2xl font-bold sm:text-3xl">{t("trust.title")}</h2>
          <p className="max-w-2xl text-muted-foreground">{t("trust.description")}</p>
        </div>
      </section>
    </div>
  );
}
