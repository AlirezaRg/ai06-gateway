/**
 * AI Contract Review — shared types and the JSON schema used to constrain
 * Claude's structured output. Business logic here is pure/testable; the
 * actual Anthropic API call lives in the server-only API route.
 */

export type RiskLevel = "low" | "medium" | "high";

export interface ContractClause {
  title: string;
  summary: string;
}

export interface ContractRisk {
  clause: string;
  level: RiskLevel;
  explanation: string;
}

export interface ContractReviewResult {
  overallRisk: RiskLevel;
  clauses: ContractClause[];
  risks: ContractRisk[];
  recommendations: string[];
}

export const CONTRACT_REVIEW_JSON_SCHEMA = {
  type: "object",
  properties: {
    overallRisk: { type: "string", enum: ["low", "medium", "high"] },
    clauses: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          summary: { type: "string" },
        },
        required: ["title", "summary"],
        additionalProperties: false,
      },
    },
    risks: {
      type: "array",
      items: {
        type: "object",
        properties: {
          clause: { type: "string" },
          level: { type: "string", enum: ["low", "medium", "high"] },
          explanation: { type: "string" },
        },
        required: ["clause", "level", "explanation"],
        additionalProperties: false,
      },
    },
    recommendations: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: ["overallRisk", "clauses", "risks", "recommendations"],
  additionalProperties: false,
} as const;

export const CONTRACT_REVIEW_SYSTEM_PROMPT = `You are a Dubai tenancy law expert assisting a tenant in reviewing their tenancy contract. Analyze the provided contract text and:
1. Extract the key clauses (rent, term, deposit, maintenance responsibilities, termination, renewal, penalties).
2. Identify risky or unusual clauses relative to standard Dubai tenancy law and RERA norms (e.g. excessive penalty clauses, unclear maintenance responsibility, illegal rent escalation, ambiguous termination terms, missing Ejari reference).
3. Rate each risk as low, medium, or high, with a plain-language explanation a non-lawyer tenant can understand.
4. Give an overall risk level for the contract.
5. Provide concrete, actionable recommendations.
Respond only with information grounded in the provided contract text. This is informational only and not legal advice.`;

export function buildContractReviewPrompt(contractText: string): string {
  return `Here is the tenancy contract text to review:\n\n${contractText}\n\nAnalyze it per your instructions.`;
}
