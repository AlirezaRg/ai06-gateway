import { NextResponse } from "next/server";
import { z } from "zod";
import Anthropic from "@anthropic-ai/sdk";
import {
  CONTRACT_REVIEW_JSON_SCHEMA,
  CONTRACT_REVIEW_SYSTEM_PROMPT,
  buildContractReviewPrompt,
  type ContractReviewResult,
} from "@/lib/contract-review";

// Server-only route. ANTHROPIC_API_KEY is read from process.env and never
// sent to the client — this file is never imported from a "use client"
// component.

export const runtime = "nodejs";

const requestSchema = z.object({
  contractText: z.string().min(20, "Contract text is too short to analyze"),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues.map((i) => i.message).join(", ") },
      { status: 400 }
    );
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "AI contract review is not configured. Set ANTHROPIC_API_KEY on the server.",
      },
      { status: 503 }
    );
  }

  try {
    const client = new Anthropic({ apiKey });

    const response = await client.messages.create({
      model: "claude-opus-5",
      max_tokens: 4096,
      system: CONTRACT_REVIEW_SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: buildContractReviewPrompt(parsed.data.contractText),
        },
      ],
      output_config: {
        format: {
          type: "json_schema",
          schema: CONTRACT_REVIEW_JSON_SCHEMA,
        },
      },
    });

    if (response.stop_reason === "refusal") {
      return NextResponse.json(
        { error: "The AI declined to analyze this contract." },
        { status: 422 }
      );
    }

    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json(
        { error: "No analysis was returned." },
        { status: 502 }
      );
    }

    const result = JSON.parse(textBlock.text) as ContractReviewResult;
    return NextResponse.json({ result });
  } catch (err) {
    console.error("Contract review failed:", err);
    return NextResponse.json(
      { error: "Failed to analyze contract. Please try again." },
      { status: 500 }
    );
  }
}
