import { describe, it, expect } from "vitest";
import {
  calculateReraIncrease,
  getMaxIncreasePercentForGap,
  getReraBand,
  validateNoticePeriod,
} from "./rera";

const FUTURE_EXPIRY = "2026-12-31";

describe("getMaxIncreasePercentForGap", () => {
  it("returns 0 when at or above market (0 or negative gap)", () => {
    expect(getMaxIncreasePercentForGap(0)).toBe(0);
    expect(getMaxIncreasePercentForGap(-5)).toBe(0);
  });
  it("returns 0 for within 10% below market", () => {
    expect(getMaxIncreasePercentForGap(5)).toBe(0);
    expect(getMaxIncreasePercentForGap(9.99)).toBe(0);
  });
  it("returns 0 exactly at the 10% boundary (boundary belongs to lower band)", () => {
    // At exactly 10%, spec says "10-20% below -> 5%", so 10 should be 5.
    expect(getMaxIncreasePercentForGap(10)).toBe(5);
  });
  it("returns 5 for 10 to <20% below market", () => {
    expect(getMaxIncreasePercentForGap(15)).toBe(5);
    expect(getMaxIncreasePercentForGap(19.99)).toBe(5);
  });
  it("returns 10 exactly at the 20% boundary", () => {
    expect(getMaxIncreasePercentForGap(20)).toBe(10);
  });
  it("returns 10 for 20 to <30% below market", () => {
    expect(getMaxIncreasePercentForGap(25)).toBe(10);
    expect(getMaxIncreasePercentForGap(29.99)).toBe(10);
  });
  it("returns 15 exactly at the 30% boundary", () => {
    expect(getMaxIncreasePercentForGap(30)).toBe(15);
  });
  it("returns 15 for 30 to <40% below market", () => {
    expect(getMaxIncreasePercentForGap(35)).toBe(15);
    expect(getMaxIncreasePercentForGap(39.99)).toBe(15);
  });
  it("returns 20 exactly at the 40% boundary and beyond", () => {
    expect(getMaxIncreasePercentForGap(40)).toBe(20);
    expect(getMaxIncreasePercentForGap(60)).toBe(20);
    expect(getMaxIncreasePercentForGap(100)).toBe(20);
  });
});

describe("getReraBand", () => {
  it("classifies bands consistently with getMaxIncreasePercentForGap", () => {
    expect(getReraBand(0)).toBe("at_or_above_market");
    expect(getReraBand(-1)).toBe("at_or_above_market");
    expect(getReraBand(5)).toBe("within_10_percent");
    expect(getReraBand(10)).toBe("10_to_20_percent");
    expect(getReraBand(20)).toBe("20_to_30_percent");
    expect(getReraBand(30)).toBe("30_to_40_percent");
    expect(getReraBand(40)).toBe("40_percent_or_more");
    expect(getReraBand(99)).toBe("40_percent_or_more");
  });
});

describe("validateNoticePeriod", () => {
  it("marks as not provided and invalid (by default) when no notice date given", () => {
    const result = validateNoticePeriod({ contractExpiryDate: FUTURE_EXPIRY });
    expect(result.provided).toBe(false);
    expect(result.daysGiven).toBeNull();
    expect(result.daysRequired).toBe(90);
    expect(result.valid).toBe(false);
  });

  it("assumes valid when assumeNoticeOnTime is true and no date given", () => {
    const result = validateNoticePeriod({
      contractExpiryDate: FUTURE_EXPIRY,
      assumeNoticeOnTime: true,
    });
    expect(result.valid).toBe(true);
    expect(result.provided).toBe(false);
  });

  it("computes days given and validity correctly for a valid 90+ day notice", () => {
    const result = validateNoticePeriod({
      contractExpiryDate: "2026-12-31",
      noticeDate: "2026-09-01",
    });
    expect(result.provided).toBe(true);
    expect(result.daysGiven).toBe(121);
    expect(result.valid).toBe(true);
  });

  it("flags as invalid when fewer than the required days are given", () => {
    const result = validateNoticePeriod({
      contractExpiryDate: "2026-12-31",
      noticeDate: "2026-12-01",
    });
    expect(result.daysGiven).toBe(30);
    expect(result.valid).toBe(false);
  });

  it("is valid at exactly the boundary (90 days)", () => {
    // Oct 2 to Dec 31 = 90 days exactly
    const result = validateNoticePeriod({
      contractExpiryDate: "2026-12-31",
      noticeDate: "2026-10-02",
    });
    expect(result.daysGiven).toBe(90);
    expect(result.valid).toBe(true);
  });

  it("is invalid at 89 days (one day short of boundary)", () => {
    const result = validateNoticePeriod({
      contractExpiryDate: "2026-12-31",
      noticeDate: "2026-10-03",
    });
    expect(result.daysGiven).toBe(89);
    expect(result.valid).toBe(false);
  });

  it("respects a custom noticePeriodRequiredDays", () => {
    const result = validateNoticePeriod({
      contractExpiryDate: "2026-12-31",
      noticeDate: "2026-12-15",
      noticePeriodRequiredDays: 14,
    });
    expect(result.daysGiven).toBe(16);
    expect(result.daysRequired).toBe(14);
    expect(result.valid).toBe(true);
  });

  it("treats a notice date after expiry as negative days (invalid)", () => {
    const result = validateNoticePeriod({
      contractExpiryDate: "2026-01-01",
      noticeDate: "2026-02-01",
    });
    expect(result.daysGiven).toBeLessThan(0);
    expect(result.valid).toBe(false);
  });

  it("accepts Date objects directly for both contractExpiryDate and noticeDate", () => {
    const result = validateNoticePeriod({
      contractExpiryDate: new Date("2026-12-31"),
      noticeDate: new Date("2026-09-01"),
    });
    expect(result.daysGiven).toBe(121);
    expect(result.valid).toBe(true);
  });

  it("throws on an invalid date string", () => {
    expect(() =>
      validateNoticePeriod({
        contractExpiryDate: "not-a-date",
      })
    ).toThrow();
  });
});

describe("calculateReraIncrease - input validation", () => {
  it("throws when currentAnnualRent is 0 or negative", () => {
    expect(() =>
      calculateReraIncrease({
        currentAnnualRent: 0,
        proposedAnnualRent: 100,
        marketAverageRent: 100,
        contractExpiryDate: FUTURE_EXPIRY,
      })
    ).toThrow(/currentAnnualRent/);
    expect(() =>
      calculateReraIncrease({
        currentAnnualRent: -10,
        proposedAnnualRent: 100,
        marketAverageRent: 100,
        contractExpiryDate: FUTURE_EXPIRY,
      })
    ).toThrow();
  });

  it("throws when proposedAnnualRent is 0 or negative", () => {
    expect(() =>
      calculateReraIncrease({
        currentAnnualRent: 100,
        proposedAnnualRent: 0,
        marketAverageRent: 100,
        contractExpiryDate: FUTURE_EXPIRY,
      })
    ).toThrow(/proposedAnnualRent/);
  });

  it("throws when marketAverageRent is 0 or negative", () => {
    expect(() =>
      calculateReraIncrease({
        currentAnnualRent: 100,
        proposedAnnualRent: 100,
        marketAverageRent: 0,
        contractExpiryDate: FUTURE_EXPIRY,
      })
    ).toThrow(/marketAverageRent/);
  });
});

describe("calculateReraIncrease - the five bands", () => {
  const marketAverageRent = 100_000;

  it("band 1: within 10% below market -> 0% allowed increase, illegal if any increase proposed", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 95_000, // 5% below
      proposedAnnualRent: 100_000,
      marketAverageRent,
      contractExpiryDate: FUTURE_EXPIRY,
      noticeDate: "2026-01-01",
    });
    expect(result.band).toBe("within_10_percent");
    expect(result.maxIncreasePercent).toBe(0);
    expect(result.maxLegalAnnualRent).toBe(95_000);
    expect(result.allowedIncreaseAmount).toBe(0);
    expect(result.isProposedRentLegal).toBe(false);
    expect(result.verdict).toBe("illegal");
  });

  it("band 2: 10-20% below market -> 5% allowed increase", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 85_000, // 15% below
      proposedAnnualRent: 89_000,
      marketAverageRent,
      contractExpiryDate: FUTURE_EXPIRY,
      noticeDate: "2026-01-01",
    });
    expect(result.band).toBe("10_to_20_percent");
    expect(result.maxIncreasePercent).toBe(5);
    expect(result.maxLegalAnnualRent).toBe(89_250);
    expect(result.isProposedRentLegal).toBe(true);
    expect(result.verdict).toBe("legal");
  });

  it("band 3: 20-30% below market -> 10% allowed increase", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 75_000, // 25% below
      proposedAnnualRent: 82_500,
      marketAverageRent,
      contractExpiryDate: FUTURE_EXPIRY,
      noticeDate: "2026-01-01",
    });
    expect(result.band).toBe("20_to_30_percent");
    expect(result.maxIncreasePercent).toBe(10);
    expect(result.maxLegalAnnualRent).toBe(82_500);
    expect(result.isProposedRentLegal).toBe(true);
    expect(result.verdict).toBe("legal");
  });

  it("band 4: 30-40% below market -> 15% allowed increase", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 65_000, // 35% below
      proposedAnnualRent: 74_750,
      marketAverageRent,
      contractExpiryDate: FUTURE_EXPIRY,
      noticeDate: "2026-01-01",
    });
    expect(result.band).toBe("30_to_40_percent");
    expect(result.maxIncreasePercent).toBe(15);
    expect(result.maxLegalAnnualRent).toBe(74_750);
    expect(result.isProposedRentLegal).toBe(true);
    expect(result.verdict).toBe("legal");
  });

  it("band 5: >=40% below market -> 20% allowed increase", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 50_000, // 50% below
      proposedAnnualRent: 60_000,
      marketAverageRent,
      contractExpiryDate: FUTURE_EXPIRY,
      noticeDate: "2026-01-01",
    });
    expect(result.band).toBe("40_percent_or_more");
    expect(result.maxIncreasePercent).toBe(20);
    expect(result.maxLegalAnnualRent).toBe(60_000);
    expect(result.isProposedRentLegal).toBe(true);
    expect(result.verdict).toBe("legal");
  });

  it("rent at or above market average -> 0% increase allowed, any increase illegal", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 100_000,
      proposedAnnualRent: 105_000,
      marketAverageRent,
      contractExpiryDate: FUTURE_EXPIRY,
      noticeDate: "2026-01-01",
    });
    expect(result.band).toBe("at_or_above_market");
    expect(result.belowMarketPercent).toBe(0);
    expect(result.maxIncreasePercent).toBe(0);
    expect(result.isProposedRentLegal).toBe(false);
    expect(result.verdict).toBe("illegal");
  });

  it("rent above market average (current > market) -> also 0% increase allowed", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 120_000,
      proposedAnnualRent: 121_000,
      marketAverageRent,
      contractExpiryDate: FUTURE_EXPIRY,
      noticeDate: "2026-01-01",
    });
    expect(result.band).toBe("at_or_above_market");
    expect(result.belowMarketPercent).toBe(0);
    expect(result.maxIncreasePercent).toBe(0);
    expect(result.maxLegalAnnualRent).toBe(120_000);
    expect(result.isProposedRentLegal).toBe(false);
    expect(result.verdict).toBe("illegal");
  });

  it("proposed rent equal to current rent is always legal (no increase), even at/above market", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 120_000,
      proposedAnnualRent: 120_000,
      marketAverageRent,
      contractExpiryDate: FUTURE_EXPIRY,
    });
    expect(result.isProposedRentLegal).toBe(true);
    expect(result.proposedIncreaseAmount).toBe(0);
    // No increase proposed, so notice period requirement is not the blocker.
    expect(result.verdict).toBe("legal");
  });
});

describe("calculateReraIncrease - boundary rent amounts", () => {
  it("proposed rent exactly at the max legal rent is legal", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 85_000,
      proposedAnnualRent: 89_250, // exactly 5% increase
      marketAverageRent: 100_000,
      contractExpiryDate: FUTURE_EXPIRY,
      noticeDate: "2026-01-01",
    });
    expect(result.isProposedRentLegal).toBe(true);
    expect(result.verdict).toBe("legal");
  });

  it("proposed rent one AED above the max legal rent is illegal", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 85_000,
      proposedAnnualRent: 89_251,
      marketAverageRent: 100_000,
      contractExpiryDate: FUTURE_EXPIRY,
      noticeDate: "2026-01-01",
    });
    expect(result.isProposedRentLegal).toBe(false);
    expect(result.verdict).toBe("illegal");
  });

  it("proposed rent below current rent (a decrease) is always legal", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 90_000,
      proposedAnnualRent: 80_000,
      marketAverageRent: 100_000,
      contractExpiryDate: FUTURE_EXPIRY,
    });
    expect(result.proposedIncreaseAmount).toBe(-10_000);
    expect(result.isProposedRentLegal).toBe(true);
    expect(result.verdict).toBe("legal");
  });
});

describe("calculateReraIncrease - notice period interplay", () => {
  it("returns verdict 'notice_invalid' when rent amount is legal but notice period is too short", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 85_000,
      proposedAnnualRent: 89_000, // within 5% legal cap
      marketAverageRent: 100_000,
      contractExpiryDate: "2026-12-31",
      noticeDate: "2026-12-01", // only 30 days notice
    });
    expect(result.isProposedRentLegal).toBe(true);
    expect(result.noticePeriod.valid).toBe(false);
    expect(result.verdict).toBe("notice_invalid");
  });

  it("returns verdict 'illegal' (not notice_invalid) when both amount and notice are invalid", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 95_000,
      proposedAnnualRent: 110_000, // exceeds legal cap
      marketAverageRent: 100_000,
      contractExpiryDate: "2026-12-31",
      noticeDate: "2026-12-01",
    });
    expect(result.isProposedRentLegal).toBe(false);
    expect(result.noticePeriod.valid).toBe(false);
    expect(result.verdict).toBe("illegal");
  });

  it("defaults to legal-amount + no-notice-provided => verdict notice_invalid when an increase is proposed", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 85_000,
      proposedAnnualRent: 89_000,
      marketAverageRent: 100_000,
      contractExpiryDate: "2026-12-31",
      // no noticeDate supplied
    });
    expect(result.noticePeriod.provided).toBe(false);
    expect(result.verdict).toBe("notice_invalid");
  });

  it("does not require notice period validity when no increase is proposed", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 85_000,
      proposedAnnualRent: 85_000,
      marketAverageRent: 100_000,
      contractExpiryDate: "2026-12-31",
      // no noticeDate supplied, no increase proposed
    });
    expect(result.verdict).toBe("legal");
  });

  it("passes assumeNoticeOnTime through and yields legal verdict when combined with a legal amount", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 85_000,
      proposedAnnualRent: 89_000,
      marketAverageRent: 100_000,
      contractExpiryDate: "2026-12-31",
      assumeNoticeOnTime: true,
    });
    expect(result.noticePeriod.valid).toBe(true);
    expect(result.verdict).toBe("legal");
  });

  it("supports a custom noticePeriodRequiredDays value", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 85_000,
      proposedAnnualRent: 89_000,
      marketAverageRent: 100_000,
      contractExpiryDate: "2026-12-31",
      noticeDate: "2026-12-15",
      noticePeriodRequiredDays: 14,
    });
    expect(result.noticePeriod.daysRequired).toBe(14);
    expect(result.noticePeriod.valid).toBe(true);
    expect(result.verdict).toBe("legal");
  });
});

describe("calculateReraIncrease - shareCard output", () => {
  it("produces correctly shaped share card data", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 85_000,
      proposedAnnualRent: 95_000,
      marketAverageRent: 100_000,
      contractExpiryDate: "2026-12-31",
      noticeDate: "2026-01-01",
    });
    expect(result.shareCard).toEqual({
      currentAnnualRent: 85_000,
      proposedAnnualRent: 95_000,
      marketAverageRent: 100_000,
      maxLegalAnnualRent: 89_250,
      verdict: "illegal",
      maxIncreasePercent: 5,
    });
  });

  it("share card reflects a legal verdict", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 85_000,
      proposedAnnualRent: 89_000,
      marketAverageRent: 100_000,
      contractExpiryDate: "2026-12-31",
      noticeDate: "2026-01-01",
    });
    expect(result.shareCard.verdict).toBe("legal");
  });
});

describe("calculateReraIncrease - proposed increase percent calculation", () => {
  it("calculates proposedIncreasePercent relative to current rent", () => {
    const result = calculateReraIncrease({
      currentAnnualRent: 100_000,
      proposedAnnualRent: 110_000,
      marketAverageRent: 150_000,
      contractExpiryDate: "2026-12-31",
      noticeDate: "2026-01-01",
    });
    expect(result.proposedIncreasePercent).toBe(10);
  });
});
