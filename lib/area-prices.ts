/**
 * Local fallback dataset mirroring supabase/migrations/0002_seed_area_prices.sql.
 * Used for the calculator when Supabase isn't configured (e.g. local dev
 * without env vars) and as the source of truth for static generation.
 */
import type { DubaiArea } from "./constants";

export interface AreaPriceEntry {
  area: DubaiArea;
  unitType: "apartment" | "villa" | "townhouse";
  bedrooms: "studio" | "1" | "2" | "3" | "4" | "5";
  averageAnnualRent: number;
}

export const AREA_PRICES: AreaPriceEntry[] = [
  { area: "Downtown Dubai", unitType: "apartment", bedrooms: "studio", averageAnnualRent: 65000 },
  { area: "Downtown Dubai", unitType: "apartment", bedrooms: "1", averageAnnualRent: 95000 },
  { area: "Downtown Dubai", unitType: "apartment", bedrooms: "2", averageAnnualRent: 150000 },
  { area: "Downtown Dubai", unitType: "apartment", bedrooms: "3", averageAnnualRent: 220000 },
  { area: "Downtown Dubai", unitType: "apartment", bedrooms: "4", averageAnnualRent: 320000 },

  { area: "Dubai Marina", unitType: "apartment", bedrooms: "studio", averageAnnualRent: 55000 },
  { area: "Dubai Marina", unitType: "apartment", bedrooms: "1", averageAnnualRent: 80000 },
  { area: "Dubai Marina", unitType: "apartment", bedrooms: "2", averageAnnualRent: 125000 },
  { area: "Dubai Marina", unitType: "apartment", bedrooms: "3", averageAnnualRent: 185000 },
  { area: "Dubai Marina", unitType: "apartment", bedrooms: "4", averageAnnualRent: 260000 },

  { area: "JBR", unitType: "apartment", bedrooms: "studio", averageAnnualRent: 60000 },
  { area: "JBR", unitType: "apartment", bedrooms: "1", averageAnnualRent: 90000 },
  { area: "JBR", unitType: "apartment", bedrooms: "2", averageAnnualRent: 140000 },
  { area: "JBR", unitType: "apartment", bedrooms: "3", averageAnnualRent: 200000 },
  { area: "JBR", unitType: "apartment", bedrooms: "4", averageAnnualRent: 280000 },

  { area: "Business Bay", unitType: "apartment", bedrooms: "studio", averageAnnualRent: 50000 },
  { area: "Business Bay", unitType: "apartment", bedrooms: "1", averageAnnualRent: 72000 },
  { area: "Business Bay", unitType: "apartment", bedrooms: "2", averageAnnualRent: 110000 },
  { area: "Business Bay", unitType: "apartment", bedrooms: "3", averageAnnualRent: 160000 },
  { area: "Business Bay", unitType: "apartment", bedrooms: "4", averageAnnualRent: 230000 },

  { area: "JVC", unitType: "apartment", bedrooms: "studio", averageAnnualRent: 32000 },
  { area: "JVC", unitType: "apartment", bedrooms: "1", averageAnnualRent: 45000 },
  { area: "JVC", unitType: "apartment", bedrooms: "2", averageAnnualRent: 65000 },
  { area: "JVC", unitType: "apartment", bedrooms: "3", averageAnnualRent: 95000 },
  { area: "JVC", unitType: "townhouse", bedrooms: "3", averageAnnualRent: 130000 },

  { area: "Dubai Hills", unitType: "apartment", bedrooms: "1", averageAnnualRent: 75000 },
  { area: "Dubai Hills", unitType: "apartment", bedrooms: "2", averageAnnualRent: 115000 },
  { area: "Dubai Hills", unitType: "apartment", bedrooms: "3", averageAnnualRent: 165000 },
  { area: "Dubai Hills", unitType: "villa", bedrooms: "4", averageAnnualRent: 280000 },
  { area: "Dubai Hills", unitType: "villa", bedrooms: "5", averageAnnualRent: 380000 },

  { area: "Al Barsha", unitType: "apartment", bedrooms: "studio", averageAnnualRent: 38000 },
  { area: "Al Barsha", unitType: "apartment", bedrooms: "1", averageAnnualRent: 55000 },
  { area: "Al Barsha", unitType: "apartment", bedrooms: "2", averageAnnualRent: 85000 },
  { area: "Al Barsha", unitType: "apartment", bedrooms: "3", averageAnnualRent: 120000 },
  { area: "Al Barsha", unitType: "villa", bedrooms: "4", averageAnnualRent: 210000 },

  { area: "Deira", unitType: "apartment", bedrooms: "studio", averageAnnualRent: 28000 },
  { area: "Deira", unitType: "apartment", bedrooms: "1", averageAnnualRent: 40000 },
  { area: "Deira", unitType: "apartment", bedrooms: "2", averageAnnualRent: 58000 },
  { area: "Deira", unitType: "apartment", bedrooms: "3", averageAnnualRent: 80000 },

  { area: "Palm Jumeirah", unitType: "apartment", bedrooms: "1", averageAnnualRent: 140000 },
  { area: "Palm Jumeirah", unitType: "apartment", bedrooms: "2", averageAnnualRent: 210000 },
  { area: "Palm Jumeirah", unitType: "apartment", bedrooms: "3", averageAnnualRent: 300000 },
  { area: "Palm Jumeirah", unitType: "villa", bedrooms: "4", averageAnnualRent: 550000 },
  { area: "Palm Jumeirah", unitType: "villa", bedrooms: "5", averageAnnualRent: 750000 },

  { area: "Arabian Ranches", unitType: "villa", bedrooms: "2", averageAnnualRent: 140000 },
  { area: "Arabian Ranches", unitType: "villa", bedrooms: "3", averageAnnualRent: 180000 },
  { area: "Arabian Ranches", unitType: "villa", bedrooms: "4", averageAnnualRent: 230000 },
  { area: "Arabian Ranches", unitType: "villa", bedrooms: "5", averageAnnualRent: 290000 },
  { area: "Arabian Ranches", unitType: "townhouse", bedrooms: "3", averageAnnualRent: 165000 },
];

export function findMarketAverageRent(params: {
  area: string;
  unitType: string;
  bedrooms: string;
}): number | null {
  const match = AREA_PRICES.find(
    (entry) =>
      entry.area === params.area &&
      entry.unitType === params.unitType &&
      entry.bedrooms === params.bedrooms
  );
  return match?.averageAnnualRent ?? null;
}

/** Returns the closest available bedroom option's price for an area/unitType if exact match not found. */
export function findClosestMarketAverageRent(params: {
  area: string;
  unitType: string;
  bedrooms: string;
}): number | null {
  const exact = findMarketAverageRent(params);
  if (exact !== null) return exact;

  const sameArea = AREA_PRICES.filter((e) => e.area === params.area);
  if (sameArea.length === 0) return null;

  const sameAreaAndType = sameArea.filter((e) => e.unitType === params.unitType);
  const pool = sameAreaAndType.length > 0 ? sameAreaAndType : sameArea;

  // Fall back to the first available entry for that area.
  return pool[0].averageAnnualRent;
}
