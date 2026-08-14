export const DUBAI_AREAS = [
  "Downtown Dubai",
  "Dubai Marina",
  "JBR",
  "Business Bay",
  "JVC",
  "Dubai Hills",
  "Al Barsha",
  "Deira",
  "Palm Jumeirah",
  "Arabian Ranches",
] as const;

export type DubaiArea = (typeof DUBAI_AREAS)[number];

export const UNIT_TYPES = ["apartment", "villa", "townhouse"] as const;

export const BEDROOM_OPTIONS = ["studio", "1", "2", "3", "4", "5"] as const;

export const MAINTENANCE_CATEGORIES = [
  "plumbing",
  "electrical",
  "ac",
  "appliance",
  "structural",
  "pest",
  "other",
] as const;

export const MAINTENANCE_PRIORITIES = [
  "low",
  "medium",
  "high",
  "urgent",
] as const;

/** SLA target resolution time in hours, per priority level. */
export const MAINTENANCE_SLA_HOURS: Record<
  (typeof MAINTENANCE_PRIORITIES)[number],
  number
> = {
  urgent: 4,
  high: 24,
  medium: 72,
  low: 168,
};

export const CHEQUE_PLAN_TYPES = [1, 2, 4] as const;

export const BRAND_COLORS = {
  primary: "#0F766E",
  accent: "#F59E0B",
} as const;
