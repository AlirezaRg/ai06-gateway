import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { buildDashboardSummary } from "@/lib/dashboard";
import { getChequeStatus } from "@/lib/cheques";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Home as HomeIcon,
  Wallet,
  Wrench,
  ClipboardList,
  Calculator,
} from "lucide-react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });
  return { title: t("title") };
}

function formatAed(amount: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(
    Math.round(amount)
  );
}

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("dashboard");
  const tCommon = await getTranslations("common");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/auth/login?next=/${locale}/dashboard`);
  }

  const [{ data: profile }, { data: tenancies }, { data: cheques }, { data: maintenanceRequests }, { data: ejariTasks }] =
    await Promise.all([
      supabase.from("profiles").select("full_name, role").eq("id", user.id).maybeSingle(),
      supabase.from("tenancies").select("id, annual_rent, start_date, end_date, landlord_name, property_id").eq("tenant_id", user.id),
      supabase.from("cheques").select("id, cheque_number, amount, due_date, status").eq("tenant_id", user.id),
      supabase.from("maintenance_requests").select("id, status").eq("tenant_id", user.id),
      supabase
        .from("ejari_tasks")
        .select("status, property_address, landlord_name, tenant_name, rent_amount, start_date, end_date, documents")
        .eq("tenant_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  if (profile?.role === "landlord") {
    redirect(`/${locale}/landlord/properties`);
  }

  const summary = buildDashboardSummary({
    tenancies: tenancies ?? [],
    cheques: cheques ?? [],
    maintenanceRequests: maintenanceRequests ?? [],
    ejariTask: ejariTasks ?? null,
  });

  const welcomeName = profile?.full_name ? `, ${profile.full_name}` : "";

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t("welcome", { name: welcomeName })}
        </h1>
        <p className="mt-3 text-muted-foreground">{t("subtitle")}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardContent className="space-y-3 pt-2">
            <div className="flex items-center gap-2 font-semibold">
              <HomeIcon className="size-5 text-primary" aria-hidden="true" />
              {t("activeTenancy")}
            </div>
            {summary.activeTenancy ? (
              <div className="space-y-1 text-sm">
                <p>
                  {t("annualRent")}: {tCommon("aed")} {formatAed(summary.activeTenancy.annual_rent)}
                </p>
                {summary.activeTenancy.landlord_name && (
                  <p>
                    {t("landlord")}: {summary.activeTenancy.landlord_name}
                  </p>
                )}
                <p>
                  {t("period")}:{" "}
                  {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
                    new Date(summary.activeTenancy.start_date)
                  )}{" "}
                  –{" "}
                  {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
                    new Date(summary.activeTenancy.end_date)
                  )}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t("noTenancy")}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 pt-2">
            <div className="flex items-center gap-2 font-semibold">
              <Wallet className="size-5 text-primary" aria-hidden="true" />
              {t("upcomingCheques")}
            </div>
            {summary.upcomingCheques.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("noCheques")}</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {summary.upcomingCheques.map((c) => {
                  const status = getChequeStatus({ dueDate: new Date(c.due_date), paid: c.status === "paid" });
                  return (
                    <li key={c.id} className="flex items-center justify-between gap-2">
                      <span>
                        #{c.cheque_number} · {tCommon("aed")} {formatAed(c.amount)} ·{" "}
                        {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(c.due_date))}
                      </span>
                      <Badge variant={status === "overdue" ? "destructive" : "secondary"}>{status}</Badge>
                    </li>
                  );
                })}
              </ul>
            )}
            <Button asChild size="sm" variant="outline">
              <Link href="/cheques">{t("viewCheques")}</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 pt-2">
            <div className="flex items-center gap-2 font-semibold">
              <Wrench className="size-5 text-primary" aria-hidden="true" />
              {t("maintenance")}
            </div>
            <p className="text-3xl font-bold">{summary.openMaintenanceCount}</p>
            <Button asChild size="sm" variant="outline">
              <Link href="/maintenance">{t("viewMaintenance")}</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 pt-2">
            <div className="flex items-center gap-2 font-semibold">
              <ClipboardList className="size-5 text-primary" aria-hidden="true" />
              {t("ejari")}
            </div>
            <Progress value={summary.ejariPercent} />
            <p className="text-sm text-muted-foreground">{summary.ejariPercent}%</p>
            <Button asChild size="sm" variant="outline">
              <Link href="/ejari">{t("viewEjari")}</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardContent className="flex flex-col items-start gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 font-semibold">
              <Calculator className="size-5 text-primary" aria-hidden="true" />
              {t("calculatorShortcut")}
            </div>
            <Button asChild>
              <Link href="/calculator">{t("openCalculator")}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
