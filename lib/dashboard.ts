/**
 * Tenant dashboard — pure aggregation logic over rows already fetched
 * from Supabase (kept separate from data-fetching so it is unit testable).
 */

import { getEjariProgress, type EjariDocuments, type EjariTaskDetails } from "./ejari";

export interface DashboardCheque {
  id: string;
  cheque_number: number;
  amount: number;
  due_date: string;
  status: string;
}

export interface DashboardMaintenanceRequest {
  id: string;
  status: string;
}

export interface DashboardTenancy {
  id: string;
  annual_rent: number;
  start_date: string;
  end_date: string;
  landlord_name: string | null;
  property_id: string | null;
}

export interface DashboardEjariTask {
  status: string;
  property_address: string | null;
  landlord_name: string | null;
  tenant_name: string | null;
  rent_amount: number | null;
  start_date: string | null;
  end_date: string | null;
  documents: Record<string, string>;
}

export interface DashboardSummary {
  activeTenancy: DashboardTenancy | null;
  upcomingCheques: DashboardCheque[];
  openMaintenanceCount: number;
  ejariPercent: number;
  hasEjariTask: boolean;
}

/** Pick the tenancy whose date range currently covers "now" (or the most
 * recently started one if none is active). */
export function selectActiveTenancy(
  tenancies: DashboardTenancy[],
  now: Date = new Date()
): DashboardTenancy | null {
  if (tenancies.length === 0) return null;

  const active = tenancies.find(
    (t) => new Date(t.start_date) <= now && new Date(t.end_date) >= now
  );
  if (active) return active;

  return [...tenancies].sort(
    (a, b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime()
  )[0];
}

/** The next N cheques that are not yet paid, soonest due date first. */
export function selectUpcomingCheques(
  cheques: DashboardCheque[],
  limit = 3
): DashboardCheque[] {
  return cheques
    .filter((c) => c.status !== "paid")
    .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime())
    .slice(0, limit);
}

export function countOpenMaintenance(
  requests: DashboardMaintenanceRequest[]
): number {
  return requests.filter((r) => r.status !== "done").length;
}

export function buildDashboardSummary(params: {
  tenancies: DashboardTenancy[];
  cheques: DashboardCheque[];
  maintenanceRequests: DashboardMaintenanceRequest[];
  ejariTask: DashboardEjariTask | null;
  now?: Date;
}): DashboardSummary {
  const { tenancies, cheques, maintenanceRequests, ejariTask, now } = params;

  const ejariPercent = ejariTask
    ? getEjariProgress({
        details: {
          propertyAddress: ejariTask.property_address ?? undefined,
          landlordName: ejariTask.landlord_name ?? undefined,
          tenantName: ejariTask.tenant_name ?? undefined,
          rentAmount: ejariTask.rent_amount ?? undefined,
          startDate: ejariTask.start_date ?? undefined,
          endDate: ejariTask.end_date ?? undefined,
        } satisfies EjariTaskDetails,
        documents: ejariTask.documents as EjariDocuments,
        submitted: ejariTask.status === "submitted" || ejariTask.status === "completed",
      }).percent
    : 0;

  return {
    activeTenancy: selectActiveTenancy(tenancies, now),
    upcomingCheques: selectUpcomingCheques(cheques),
    openMaintenanceCount: countOpenMaintenance(maintenanceRequests),
    ejariPercent,
    hasEjariTask: Boolean(ejariTask),
  };
}
