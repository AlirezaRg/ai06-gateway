import { describe, it, expect } from "vitest";
import { getChequeReminderState, getMaintenanceReminderState } from "./notifications";

describe("getChequeReminderState", () => {
  const now = new Date("2026-09-02T00:00:00Z");

  it("returns none for paid cheques", () => {
    expect(
      getChequeReminderState({ dueDate: "2026-09-03", status: "paid", now })
    ).toBe("none");
  });

  it("returns none for bounced cheques", () => {
    expect(
      getChequeReminderState({ dueDate: "2026-09-03", status: "bounced", now })
    ).toBe("none");
  });

  it("returns overdue when due date has passed", () => {
    expect(
      getChequeReminderState({ dueDate: "2026-08-20", status: "upcoming", now })
    ).toBe("overdue");
  });

  it("returns due_soon within 7 days", () => {
    expect(
      getChequeReminderState({ dueDate: "2026-09-08", status: "upcoming", now })
    ).toBe("due_soon");
  });

  it("returns none when due date is far away", () => {
    expect(
      getChequeReminderState({ dueDate: "2026-12-01", status: "upcoming", now })
    ).toBe("none");
  });

  it("treats the boundary day (exactly 7 days) as due_soon", () => {
    expect(
      getChequeReminderState({ dueDate: "2026-09-09", status: "upcoming", now })
    ).toBe("due_soon");
  });
});

describe("getMaintenanceReminderState", () => {
  const now = new Date("2026-09-02T12:00:00Z");

  it("returns none when done", () => {
    expect(
      getMaintenanceReminderState({
        slaDueAt: "2026-09-01T00:00:00Z",
        status: "done",
        now,
      })
    ).toBe("none");
  });

  it("returns none when no sla_due_at", () => {
    expect(
      getMaintenanceReminderState({ slaDueAt: null, status: "open", now })
    ).toBe("none");
  });

  it("returns breached when past due", () => {
    expect(
      getMaintenanceReminderState({
        slaDueAt: "2026-09-02T10:00:00Z",
        status: "open",
        now,
      })
    ).toBe("breached");
  });

  it("returns at_risk within the risk window", () => {
    expect(
      getMaintenanceReminderState({
        slaDueAt: "2026-09-02T14:00:00Z",
        status: "in_progress",
        now,
      })
    ).toBe("at_risk");
  });

  it("returns none when well within SLA", () => {
    expect(
      getMaintenanceReminderState({
        slaDueAt: "2026-09-05T00:00:00Z",
        status: "open",
        now,
      })
    ).toBe("none");
  });
});
