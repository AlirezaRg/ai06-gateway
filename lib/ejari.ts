/**
 * Ejari Assistant — business logic for the step wizard, document
 * checklist, and progress tracking.
 */

export const EJARI_REQUIRED_DOCUMENTS = [
  "passport",
  "visa",
  "emiratesId",
  "tenancyContract",
  "titleDeed",
  "din",
] as const;

export type EjariDocumentKey = (typeof EJARI_REQUIRED_DOCUMENTS)[number];

export const EJARI_STEPS = [
  "documents",
  "details",
  "upload",
  "review",
  "done",
] as const;

export type EjariStep = (typeof EJARI_STEPS)[number];

export interface EjariTaskDetails {
  propertyAddress?: string;
  landlordName?: string;
  tenantName?: string;
  rentAmount?: number;
  startDate?: string;
  endDate?: string;
}

/** Map of document key -> uploaded file URL (or undefined if not uploaded). */
export type EjariDocuments = Partial<Record<EjariDocumentKey, string>>;

export interface EjariProgress {
  completedSteps: number;
  totalSteps: number;
  percent: number;
  currentStep: EjariStep;
}

/**
 * Determine whether the tenancy-details step is complete: all required
 * fields present and rent amount is positive, with a valid date range.
 */
export function isDetailsStepComplete(details: EjariTaskDetails): boolean {
  if (
    !details.propertyAddress ||
    !details.landlordName ||
    !details.tenantName ||
    !details.startDate ||
    !details.endDate
  ) {
    return false;
  }
  if (details.rentAmount === undefined || details.rentAmount <= 0) {
    return false;
  }
  return new Date(details.endDate) > new Date(details.startDate);
}

/** Determine whether all required documents have been uploaded. */
export function isUploadStepComplete(documents: EjariDocuments): boolean {
  return EJARI_REQUIRED_DOCUMENTS.every((key) => Boolean(documents[key]));
}

export function getDocumentChecklist(
  documents: EjariDocuments
): { key: EjariDocumentKey; uploaded: boolean }[] {
  return EJARI_REQUIRED_DOCUMENTS.map((key) => ({
    key,
    uploaded: Boolean(documents[key]),
  }));
}

/**
 * Compute overall wizard progress given the current state of details and
 * documents. Steps: documents -> details -> upload -> review -> done.
 */
export function getEjariProgress(params: {
  details: EjariTaskDetails;
  documents: EjariDocuments;
  submitted: boolean;
}): EjariProgress {
  const { details, documents, submitted } = params;

  const detailsDone = isDetailsStepComplete(details);
  const uploadDone = isUploadStepComplete(documents);
  const someDocsUploaded = EJARI_REQUIRED_DOCUMENTS.some((key) =>
    Boolean(documents[key])
  );

  let completedSteps = 0;
  let currentStep: EjariStep = "documents";

  if (someDocsUploaded || detailsDone) {
    completedSteps = 1; // "documents" checklist reviewed
    currentStep = "details";
  }
  if (detailsDone) {
    completedSteps = 2;
    currentStep = "upload";
  }
  if (detailsDone && uploadDone) {
    completedSteps = 3;
    currentStep = "review";
  }
  if (detailsDone && uploadDone && submitted) {
    completedSteps = 4;
    currentStep = "done";
  }
  if (submitted && detailsDone && uploadDone) {
    completedSteps = 5;
  }

  const totalSteps = EJARI_STEPS.length;
  const percent = Math.round((completedSteps / totalSteps) * 100);

  return { completedSteps, totalSteps, percent, currentStep };
}

/**
 * Compute the recommended Ejari registration reminder date: a configurable
 * number of days before the tenancy start date (default 3 days), since
 * Ejari registration should typically happen at or shortly after move-in.
 */
export function getEjariReminderDate(
  startDate: string | Date,
  daysBefore = 3
): Date {
  const d = startDate instanceof Date ? startDate : new Date(startDate);
  const reminder = new Date(d);
  reminder.setDate(reminder.getDate() - daysBefore);
  return reminder;
}
