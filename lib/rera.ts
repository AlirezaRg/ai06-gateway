/**
 * RERA Rent Increase Calculator — business logic
 *
 * Implements Dubai Decree No. 43 of 2013 on determining increases in
 * real property rent in the Emirate of Dubai.
 *
 * Rules:
 *  - If current rent is within 10% below the market average -> 0% max increase
 *  - 10% to <20% below market -> 5% max increase
 *  - 20% to <30% below market -> 10% max increase
 *  - 30% to <40% below market -> 15% max increase
 *  - 40% or more below market -> 20% max increase
 *  - If current rent is at or above the market average -> 0% increase allowed
 *
 * Notice period:
 *  - The landlord must give the tenant written notice at least
 *    `noticePeriodRequiredDays` (default 90) days before the contract
 *    expiry date for the increase to be legally enforceable.
 */

export type UnitType = "apartment" | "villa" | "townhouse";

export interface ReraCalculationInput {
  /** Current annual rent the tenant is paying, in AED. Must be > 0. */
  currentAnnualRent: number;
  /** The new annual rent proposed by the landlord, in AED. Must be > 0. */
  proposedAnnualRent: number;
  /** The RERA / market average annual rent for a comparable unit, in AED. Must be > 0. */
  marketAverageRent: number;
  /** Contract expiry date (ISO date string or Date). */
  contractExpiryDate: string | Date;
  /**
   * The date the landlord served written notice of the increase.
   * If omitted, the notice period is treated as not-yet-served
   * (validity depends on `assumeNoticeOnTime`).
   */
  noticeDate?: string | Date | null;
  /** Minimum required notice period in days. Defaults to 90. */
  noticePeriodRequiredDays?: number;
  /**
   * When no noticeDate is supplied, whether to assume notice will be
   * served on time (does not affect legality of the rent amount itself,
   * only the `noticePeriod.valid` flag and messaging).
   * Defaults to false (unknown / not yet served).
   */
  assumeNoticeOnTime?: boolean;
}

export type ReraBand =
  | "at_or_above_market"
  | "within_10_percent"
  | "10_to_20_percent"
  | "20_to_30_percent"
  | "30_to_40_percent"
  | "40_percent_or_more";

export interface NoticePeriodResult {
  /** Whether a notice date was supplied. */
  provided: boolean;
  /** Number of days between notice date and contract expiry (null if not provided). */
  daysGiven: number | null;
  /** Minimum required number of days. */
  daysRequired: number;
  /** Whether the notice period requirement is satisfied. */
  valid: boolean;
}

export interface ShareCardData {
  currentAnnualRent: number;
  proposedAnnualRent: number;
  marketAverageRent: number;
  maxLegalAnnualRent: number;
  verdict: "legal" | "illegal";
  maxIncreasePercent: number;
}

export interface ReraCalculationResult {
  /** Percentage band the current rent falls into relative to market average. */
  band: ReraBand;
  /** How far below market the current rent is, as a percentage (0 if at/above market). Rounded to 2 decimals. */
  belowMarketPercent: number;
  /** Maximum increase percentage allowed by law for this band (0, 5, 10, 15, or 20). */
  maxIncreasePercent: number;
  /** Maximum legal new annual rent in AED. */
  maxLegalAnnualRent: number;
  /** Maximum legal increase amount in AED (maxLegalAnnualRent - currentAnnualRent, never negative). */
  allowedIncreaseAmount: number;
  /** The increase amount the landlord is proposing, in AED (can be negative if a decrease). */
  proposedIncreaseAmount: number;
  /** The increase percentage the landlord is proposing, relative to current rent. */
  proposedIncreasePercent: number;
  /** Whether the proposed rent is within the legal maximum. */
  isProposedRentLegal: boolean;
  /** Notice period validation details. */
  noticePeriod: NoticePeriodResult;
  /**
   * Overall verdict combining rent-amount legality and notice-period validity.
   * "legal" only when both the amount is within limits AND the notice period is valid.
   */
  verdict: "legal" | "illegal" | "notice_invalid";
  /** Data prepared for a shareable result card UI. */
  shareCard: ShareCardData;
}

const DEFAULT_NOTICE_PERIOD_DAYS = 90;

function toDate(value: string | Date): Date {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) {
    throw new Error(`Invalid date: ${String(value)}`);
  }
  return d;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function daysBetween(from: Date, to: Date): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((to.getTime() - from.getTime()) / msPerDay);
}

/**
 * Determine the maximum legal rent increase percentage allowed under
 * Decree 43/2013, given how far below market the current rent is.
 */
export function getMaxIncreasePercentForGap(belowMarketPercent: number): number {
  if (belowMarketPercent <= 0) return 0;
  if (belowMarketPercent < 10) return 0;
  if (belowMarketPercent < 20) return 5;
  if (belowMarketPercent < 30) return 10;
  if (belowMarketPercent < 40) return 15;
  return 20;
}

export function getReraBand(belowMarketPercent: number): ReraBand {
  if (belowMarketPercent <= 0) return "at_or_above_market";
  if (belowMarketPercent < 10) return "within_10_percent";
  if (belowMarketPercent < 20) return "10_to_20_percent";
  if (belowMarketPercent < 30) return "20_to_30_percent";
  if (belowMarketPercent < 40) return "30_to_40_percent";
  return "40_percent_or_more";
}

export function validateNoticePeriod(params: {
  contractExpiryDate: string | Date;
  noticeDate?: string | Date | null;
  noticePeriodRequiredDays?: number;
  assumeNoticeOnTime?: boolean;
}): NoticePeriodResult {
  const daysRequired =
    params.noticePeriodRequiredDays ?? DEFAULT_NOTICE_PERIOD_DAYS;
  const expiry = toDate(params.contractExpiryDate);

  if (!params.noticeDate) {
    return {
      provided: false,
      daysGiven: null,
      daysRequired,
      valid: Boolean(params.assumeNoticeOnTime),
    };
  }

  const notice = toDate(params.noticeDate);
  const daysGiven = daysBetween(notice, expiry);

  return {
    provided: true,
    daysGiven,
    daysRequired,
    valid: daysGiven >= daysRequired,
  };
}

export function calculateReraIncrease(
  input: ReraCalculationInput
): ReraCalculationResult {
  const {
    currentAnnualRent,
    proposedAnnualRent,
    marketAverageRent,
    contractExpiryDate,
    noticeDate = null,
    noticePeriodRequiredDays = DEFAULT_NOTICE_PERIOD_DAYS,
    assumeNoticeOnTime = false,
  } = input;

  if (currentAnnualRent <= 0) {
    throw new Error("currentAnnualRent must be greater than 0");
  }
  if (proposedAnnualRent <= 0) {
    throw new Error("proposedAnnualRent must be greater than 0");
  }
  if (marketAverageRent <= 0) {
    throw new Error("marketAverageRent must be greater than 0");
  }

  const belowMarketPercentRaw =
    ((marketAverageRent - currentAnnualRent) / marketAverageRent) * 100;
  const belowMarketPercent = round2(Math.max(0, belowMarketPercentRaw));

  const band = getReraBand(belowMarketPercent);
  const maxIncreasePercent = getMaxIncreasePercentForGap(belowMarketPercent);

  const maxLegalAnnualRent = round2(
    currentAnnualRent * (1 + maxIncreasePercent / 100)
  );
  const allowedIncreaseAmount = round2(
    Math.max(0, maxLegalAnnualRent - currentAnnualRent)
  );

  const proposedIncreaseAmount = round2(
    proposedAnnualRent - currentAnnualRent
  );
  const proposedIncreasePercent = round2(
    (proposedIncreaseAmount / currentAnnualRent) * 100
  );

  // Use a tiny epsilon to avoid floating point false negatives at exact boundaries.
  const EPS = 1e-6;
  const isProposedRentLegal = proposedAnnualRent <= maxLegalAnnualRent + EPS;

  const noticePeriod = validateNoticePeriod({
    contractExpiryDate,
    noticeDate,
    noticePeriodRequiredDays,
    assumeNoticeOnTime,
  });

  let verdict: ReraCalculationResult["verdict"];
  if (!isProposedRentLegal) {
    verdict = "illegal";
  } else if (proposedIncreaseAmount > EPS && !noticePeriod.valid) {
    // Only the notice period matters if an actual increase is being proposed.
    verdict = "notice_invalid";
  } else {
    verdict = "legal";
  }

  const shareCard: ShareCardData = {
    currentAnnualRent: round2(currentAnnualRent),
    proposedAnnualRent: round2(proposedAnnualRent),
    marketAverageRent: round2(marketAverageRent),
    maxLegalAnnualRent,
    verdict: isProposedRentLegal ? "legal" : "illegal",
    maxIncreasePercent,
  };

  return {
    band,
    belowMarketPercent,
    maxIncreasePercent,
    maxLegalAnnualRent,
    allowedIncreaseAmount,
    proposedIncreaseAmount,
    proposedIncreasePercent,
    isProposedRentLegal,
    noticePeriod,
    verdict,
    shareCard,
  };
}
