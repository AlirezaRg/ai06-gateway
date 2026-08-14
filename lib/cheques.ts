/**
 * Cheque Planner — business logic for generating 1/2/4-cheque payment
 * plans and computing cashflow calendar / status.
 */

export type ChequePlanType = 1 | 2 | 4;
export type ChequeStatus = "upcoming" | "due_soon" | "paid" | "overdue" | "bounced";

export interface PlannedCheque {
  chequeNumber: number;
  amount: number;
  dueDate: Date;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

/**
 * Generate a cheque payment plan for the given annual rent, split evenly
 * across `planType` cheques (1, 2, or 4), spaced evenly through the year
 * starting at `firstDueDate`. Any rounding remainder (due to division) is
 * added to the final cheque so the sum always equals the annual rent
 * exactly.
 */
export function generateChequePlan(params: {
  annualRent: number;
  planType: ChequePlanType;
  firstDueDate: string | Date;
}): PlannedCheque[] {
  const { annualRent, planType, firstDueDate } = params;

  if (annualRent <= 0) {
    throw new Error("annualRent must be greater than 0");
  }

  const start =
    firstDueDate instanceof Date ? firstDueDate : new Date(firstDueDate);
  if (Number.isNaN(start.getTime())) {
    throw new Error(`Invalid firstDueDate: ${String(firstDueDate)}`);
  }

  const monthsBetweenCheques = 12 / planType;
  const baseAmount = round2(annualRent / planType);

  const cheques: PlannedCheque[] = [];
  let runningTotal = 0;

  for (let i = 0; i < planType; i++) {
    const isLast = i === planType - 1;
    const amount = isLast ? round2(annualRent - runningTotal) : baseAmount;
    runningTotal = round2(runningTotal + amount);

    cheques.push({
      chequeNumber: i + 1,
      amount,
      dueDate: addMonths(start, i * monthsBetweenCheques),
    });
  }

  return cheques;
}

/**
 * Determine a cheque's display status based on its due date and paid
 * flag. `dueSoonThresholdDays` controls how many days ahead counts as
 * "due soon" (default 7).
 */
export function getChequeStatus(params: {
  dueDate: string | Date;
  paid: boolean;
  bounced?: boolean;
  today?: string | Date;
  dueSoonThresholdDays?: number;
}): ChequeStatus {
  const {
    dueDate,
    paid,
    bounced = false,
    today = new Date(),
    dueSoonThresholdDays = 7,
  } = params;

  if (bounced) return "bounced";
  if (paid) return "paid";

  const due = dueDate instanceof Date ? dueDate : new Date(dueDate);
  const now = today instanceof Date ? today : new Date(today);

  const msPerDay = 1000 * 60 * 60 * 24;
  const daysUntilDue = Math.ceil((due.getTime() - now.getTime()) / msPerDay);

  if (daysUntilDue < 0) return "overdue";
  if (daysUntilDue <= dueSoonThresholdDays) return "due_soon";
  return "upcoming";
}

/**
 * Group a list of cheques by month for a cashflow calendar view.
 * Returns entries sorted chronologically, keyed by "YYYY-MM".
 */
export function groupChequesByMonth<T extends { dueDate: string | Date }>(
  cheques: T[]
): { month: string; cheques: T[] }[] {
  const map = new Map<string, T[]>();

  for (const cheque of cheques) {
    const d = cheque.dueDate instanceof Date ? cheque.dueDate : new Date(cheque.dueDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const existing = map.get(key);
    if (existing) {
      existing.push(cheque);
    } else {
      map.set(key, [cheque]);
    }
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, monthCheques]) => ({ month, cheques: monthCheques }));
}
