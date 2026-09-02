import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { PropertyManager } from "@/components/landlord/property-manager";
import type { Database } from "@/lib/supabase/types";

type TenancyRow = Database["public"]["Tables"]["tenancies"]["Row"];
type MaintenanceRow = Database["public"]["Tables"]["maintenance_requests"]["Row"];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "landlord" });
  return { title: t("title") };
}

export default async function LandlordPropertiesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("landlord");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/auth/login?next=/${locale}/landlord/properties`);
  }

  const { data: properties } = await supabase
    .from("properties")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  const propertyIds = (properties ?? []).map((p) => p.id);

  let tenancies: TenancyRow[] = [];
  let maintenanceRequests: MaintenanceRow[] = [];

  if (propertyIds.length > 0) {
    const { data: tenancyRows } = await supabase
      .from("tenancies")
      .select("*")
      .in("property_id", propertyIds);
    tenancies = tenancyRows ?? [];

    const tenancyIds = tenancies.map((t) => t.id);
    if (tenancyIds.length > 0) {
      const { data: maintenanceRows } = await supabase
        .from("maintenance_requests")
        .select("*")
        .in("tenancy_id", tenancyIds);
      maintenanceRequests = maintenanceRows ?? [];
    }
  }

  const tenanciesByProperty: Record<string, TenancyRow[]> = {};
  for (const tenancy of tenancies) {
    if (!tenancy.property_id) continue;
    (tenanciesByProperty[tenancy.property_id] ??= []).push(tenancy);
  }

  const maintenanceByProperty: Record<string, MaintenanceRow[]> = {};
  for (const request of maintenanceRequests) {
    const tenancy = tenancies.find((t) => t.id === request.tenancy_id);
    if (!tenancy?.property_id) continue;
    (maintenanceByProperty[tenancy.property_id] ??= []).push(request);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="mt-3 text-muted-foreground">{t("subtitle")}</p>
      </div>
      <PropertyManager
        ownerId={user.id}
        initialProperties={properties ?? []}
        tenanciesByProperty={tenanciesByProperty}
        maintenanceByProperty={maintenanceByProperty}
      />
    </div>
  );
}
