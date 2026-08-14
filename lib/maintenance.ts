/**
 * Maintenance Tracker — SLA timer and escalation business logic.
 */

import { MAINTENANCE_SLA_HOURS } from "./constants";

export type MaintenancePriority = "low" | "medium" | "high" | "urgent";
export type MaintenanceStatus = "open" | "in_progress" | "done";
export type SlaState = "within_sla" | "at_risk" | "breached" | "resolved";

/** Compute the SLA due timestamp given a creation time and priority. */
export function computeSlaDueAt(
  createdAt: string | Date,
  priority: MaintenancePriority
): Date {
  const created = createdAt instanceof Date ? createdAt : new Date(createdAt);
  const hours = MAINTENANCE_SLA_HOURS[priority];
  return new Date(created.getTime() + hours * 60 * 60 * 1000);
}

/**
 * Determine the current SLA state for a maintenance request.
 * "at_risk" applies once less than `atRiskThresholdPercent` (default 20%)
 * of the total SLA window remains.
 */
export function getSlaState(params: {
  createdAt: string | Date;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  now?: string | Date;
  atRiskThresholdPercent?: number;
}): SlaState {
  const {
    createdAt,
    priority,
    status,
    now = new Date(),
    atRiskThresholdPercent = 20,
  } = params;

  if (status === "done") return "resolved";

  const created = createdAt instanceof Date ? createdAt : new Date(createdAt);
  const current = now instanceof Date ? now : new Date(now);
  const dueAt = computeSlaDueAt(created, priority);

  const totalWindowMs = dueAt.getTime() - created.getTime();
  const remainingMs = dueAt.getTime() - current.getTime();

  if (remainingMs <= 0) return "breached";

  const remainingPercent = (remainingMs / totalWindowMs) * 100;
  if (remainingPercent <= atRiskThresholdPercent) return "at_risk";

  return "within_sla";
}

/** Hours remaining until SLA breach (negative if already breached). */
export function getSlaHoursRemaining(params: {
  createdAt: string | Date;
  priority: MaintenancePriority;
  now?: string | Date;
}): number {
  const { createdAt, priority, now = new Date() } = params;
  const created = createdAt instanceof Date ? createdAt : new Date(createdAt);
  const current = now instanceof Date ? now : new Date(now);
  const dueAt = computeSlaDueAt(created, priority);

  return Math.round(((dueAt.getTime() - current.getTime()) / (1000 * 60 * 60)) * 10) / 10;
}

/** Whether a request should trigger an escalation alert. */
export function shouldEscalate(params: {
  createdAt: string | Date;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  now?: string | Date;
}): boolean {
  const state = getSlaState(params);
  return state === "breached" || state === "at_risk";
}

/** Valid workflow transitions for a maintenance request's status. */
const VALID_TRANSITIONS: Record<MaintenanceStatus, MaintenanceStatus[]> = {
  open: ["in_progress"],
  in_progress: ["done", "open"],
  done: [],
};

export function canTransition(
  from: MaintenanceStatus,
  to: MaintenanceStatus
): boolean {
  return VALID_TRANSITIONS[from].includes(to);
}
