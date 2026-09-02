import { describe, it, expect } from "vitest";
import {
  selectActiveTenancy,
  selectUpcomingCheques,
  countOpenMaintenance,
  buildDashboardSummary,
  type DashboardTenancy,
  type DashboardCheque,
} from "./dashboard";

const now = new Date("2026-09-02T00:00:00Z");

describe("selectActiveTenancy", () => {
  it("returns null for no tenancies", () => {
    expect(selectActiveTenancy([], now)).toBeNull();
  });

  it("picks the tenancy currently in range", () => {
    const tenancies: DashboardTenancy[] = [
      { id: "a", annual_rent: 1, start_date: "2025-01-01", end_date: "2025-12-31", landlord_name: null, property_id: null },
      { id: "b", annual_rent: 2, start_date: "2026-06-01", end_date: "2027-05-31", landlord_name: null, property_id: null },
    ];
    expect(selectActiveTenancy(tenancies, now)?.id).toBe("b");
  });

  it("falls back to the most recently started tenancy", () => {
    const tenancies: DashboardTenancy[] = [
      { id: "old", annual_rent: 1, start_date: "2020-01-01", end_date: "2021-01-01", landlord_name: null, property_id: null },
      { id: "newer", annual_rent: 1, start_date: "2022-01-01", end_date: "2023-01-01", landlord_name: null, property_id: null },
    ];
    expect(selectActiveTenancy(tenancies, now)?.id).toBe("newer");
  });
});

describe("selectUpcomingCheques", () => {
  it("excludes paid cheques and sorts by due date", () => {
    const cheques: DashboardCheque[] = [
      { id: "1", cheque_number: 1, amount: 100, due_date: "2026-10-01", status: "upcoming" },
      { id: "2", cheque_number: 2, amount: 100, due_date: "2026-09-05", status: "due_soon" },
      { id: "3", cheque_number: 3, amount: 100, due_date: "2026-08-01", status: "paid" },
    ];
    const result = selectUpcomingCheques(cheques);
    expect(result.map((c) => c.id)).toEqual(["2", "1"]);
  });

  it("limits the result", () => {
    const cheques: DashboardCheque[] = Array.from({ length: 5 }, (_, i) => ({
      id: String(i),
      cheque_number: i,
      amount: 100,
      due_date: `2026-10-0${i + 1}`,
      status: "upcoming",
    }));
    expect(selectUpcomingCheques(cheques, 2)).toHaveLength(2);
  });
});

describe("countOpenMaintenance", () => {
  it("counts everything not done", () => {
    expect(
      countOpenMaintenance([
        { id: "1", status: "open" },
        { id: "2", status: "in_progress" },
        { id: "3", status: "done" },
      ])
    ).toBe(2);
  });
});

describe("buildDashboardSummary", () => {
  it("returns 0 ejari percent when no task exists", () => {
    const summary = buildDashboardSummary({
      tenancies: [],
      cheques: [],
      maintenanceRequests: [],
      ejariTask: null,
      now,
    });
    expect(summary.ejariPercent).toBe(0);
    expect(summary.hasEjariTask).toBe(false);
    expect(summary.activeTenancy).toBeNull();
  });

  it("aggregates all fields together", () => {
    const summary = buildDashboardSummary({
      tenancies: [
        { id: "t1", annual_rent: 90000, start_date: "2026-01-01", end_date: "2026-12-31", landlord_name: "Acme", property_id: null },
      ],
      cheques: [
        { id: "c1", cheque_number: 1, amount: 22500, due_date: "2026-09-05", status: "upcoming" },
      ],
      maintenanceRequests: [{ id: "m1", status: "open" }],
      ejariTask: {
        status: "in_progress",
        property_address: "Marina",
        landlord_name: "Acme",
        tenant_name: "Jane",
        rent_amount: 90000,
        start_date: "2026-01-01",
        end_date: "2026-12-31",
        documents: { passport: "x" },
      },
      now,
    });
    expect(summary.activeTenancy?.id).toBe("t1");
    expect(summary.upcomingCheques).toHaveLength(1);
    expect(summary.openMaintenanceCount).toBe(1);
    expect(summary.hasEjariTask).toBe(true);
    expect(summary.ejariPercent).toBeGreaterThan(0);
  });
});
