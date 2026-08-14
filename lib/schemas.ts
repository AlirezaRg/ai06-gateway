import { z } from "zod";
import { DUBAI_AREAS, UNIT_TYPES, BEDROOM_OPTIONS, MAINTENANCE_CATEGORIES, MAINTENANCE_PRIORITIES, CHEQUE_PLAN_TYPES } from "./constants";

export const reraCalculatorFormSchema = z.object({
  currentAnnualRent: z.coerce.number().positive(),
  proposedAnnualRent: z.coerce.number().positive(),
  area: z.enum(DUBAI_AREAS),
  unitType: z.enum(UNIT_TYPES),
  bedrooms: z.enum(BEDROOM_OPTIONS),
  contractExpiryDate: z.string().min(1),
  noticeDate: z.string().optional().or(z.literal("")),
});

export type ReraCalculatorFormValues = z.infer<typeof reraCalculatorFormSchema>;

export const ejariDetailsSchema = z.object({
  propertyAddress: z.string().min(3),
  landlordName: z.string().min(2),
  tenantName: z.string().min(2),
  rentAmount: z.coerce.number().positive(),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
});

export type EjariDetailsFormValues = z.infer<typeof ejariDetailsSchema>;

export const chequePlanFormSchema = z.object({
  annualRent: z.coerce.number().positive(),
  planType: z.coerce.number().refine((v) => (CHEQUE_PLAN_TYPES as readonly number[]).includes(v), {
    message: "planType must be 1, 2, or 4",
  }),
  firstDueDate: z.string().min(1),
});

export type ChequePlanFormValues = z.infer<typeof chequePlanFormSchema>;

export const maintenanceRequestSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().max(2000).optional().or(z.literal("")),
  category: z.enum(MAINTENANCE_CATEGORIES),
  priority: z.enum(MAINTENANCE_PRIORITIES),
});

export type MaintenanceRequestFormValues = z.infer<typeof maintenanceRequestSchema>;

export const contractReviewUploadSchema = z.object({
  fileUrl: z.string().url(),
});

export type ContractReviewUploadValues = z.infer<typeof contractReviewUploadSchema>;
