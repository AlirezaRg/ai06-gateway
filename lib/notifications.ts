/**
 * In-app notifications — pure "due soon / overdue" business logic shared
 * by the Postgres function (supabase/migrations/0004_role_and_notifications.sql)
 * and any client-side checks/tests. Keeping this logic here (rather than
 * only in SQL) makes it independently testable.
 */

export const CHEQUE_DUE_SOON_DAYS = 7;
export const MAINTENANCE_AT_RISK_HOURS = 4;

export type ChequeReminderState = "none" | "due_soon" | "overdue";

export function getChequeReminderState(params: {
  dueDate: string | Date;
  status: string;
  now?: string | Date;
}): ChequeReminderState {
  const { dueDate, status, now = new Date() } = params;
  if (status === "paid" || status === "bounced") return "none";

  const due = dueDate instanceof Date ? dueDate : new Date(dueDate);
  const current = now instanceof Date ? now : new Date(now);

  const msPerDay = 24 * 60 * 60 * 1000;
  const daysUntilDue = Math.ceil((due.getTime() - current.getTime()) / msPerDay);

  if (daysUntilDue < 0) return "overdue";
  if (daysUntilDue <= CHEQUE_DUE_SOON_DAYS) return "due_soon";
  return "none";
}

export type MaintenanceReminderState = "none" | "at_risk" | "breached";

export function getMaintenanceReminderState(params: {
  slaDueAt: string | Date | null;
  status: string;
  now?: string | Date;
}): MaintenanceReminderState {
  const { slaDueAt, status, now = new Date() } = params;
  if (status === "done" || !slaDueAt) return "none";

  const due = slaDueAt instanceof Date ? slaDueAt : new Date(slaDueAt);
  const current = now instanceof Date ? now : new Date(now);

  const msRemaining = due.getTime() - current.getTime();
  if (msRemaining < 0) return "breached";
  if (msRemaining <= MAINTENANCE_AT_RISK_HOURS * 60 * 60 * 1000) return "at_risk";
  return "none";
}
