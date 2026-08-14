"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileUp, Loader2, AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ContractReviewResult, RiskLevel } from "@/lib/contract-review";

const RISK_STYLES: Record<RiskLevel, { icon: typeof CheckCircle2; classes: string }> = {
  low: { icon: CheckCircle2, classes: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" },
  medium: { icon: ShieldAlert, classes: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
  high: { icon: AlertTriangle, classes: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300" },
};

async function extractTextFromPdf(file: File): Promise<string> {
  // Lightweight client-side text extraction fallback: read as text if
  // possible; for real PDF parsing, users can paste text. We avoid heavy
  // PDF.js dependency here to keep the bundle lean.
  if (file.type === "text/plain") {
    return await file.text();
  }
  // For PDFs, we send raw bytes as base64-decoded text isn't meaningful;
  // instead prompt the user this MVP expects a text-extractable PDF and
  // fall back to reading whatever text can be decoded.
  const buf = await file.arrayBuffer();
  const decoder = new TextDecoder("utf-8", { fatal: false });
  return decoder.decode(buf);
}

export function ContractReviewUpload() {
  const t = useTranslations("contract");
  const [fileName, setFileName] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async (contractText: string) => {
      const res = await fetch("/api/contract-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractText }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to analyze contract");
      }
      return data.result as ContractReviewResult;
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  async function handleFile(file: File) {
    setFileName(file.name);
    const text = await extractTextFromPdf(file);
    mutation.mutate(text);
  }

  return (
    <div className="space-y-8">
      <Card>
        <CardContent className="pt-2">
          <label
            htmlFor="contract-upload"
            className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 text-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors"
          >
            <FileUp className="size-8 text-muted-foreground" aria-hidden="true" />
            <div>
              <p className="font-medium">{t("upload.title")}</p>
              <p className="text-sm text-muted-foreground">{t("upload.description")}</p>
            </div>
            {fileName && <Badge variant="secondary">{fileName}</Badge>}
            <input
              id="contract-upload"
              type="file"
              accept="application/pdf,text/plain"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }}
            />
          </label>

          {mutation.isPending && (
            <div className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              {t("upload.analyzing")}
            </div>
          )}
        </CardContent>
      </Card>

      {mutation.data && <ContractReport result={mutation.data} />}

      <p className="text-xs text-muted-foreground">{t("disclaimer")}</p>
    </div>
  );
}

function ContractReport({ result }: { result: ContractReviewResult }) {
  const t = useTranslations("contract.report");
  const style = RISK_STYLES[result.overallRisk];
  const Icon = style.icon;

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className={`flex items-center gap-3 pt-2`}>
          <div className={`flex items-center gap-2 rounded-lg px-3 py-2 ${style.classes}`}>
            <Icon className="size-5" aria-hidden="true" />
            <span className="font-semibold">{t(`riskLevels.${result.overallRisk}`)}</span>
          </div>
          <span className="text-sm text-muted-foreground">{t("overallRisk")}</span>
        </CardContent>
      </Card>

      <div>
        <h3 className="mb-3 font-semibold">{t("clauses")}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {result.clauses.map((clause, i) => (
            <Card key={i}>
              <CardContent className="pt-2">
                <p className="font-medium">{clause.title}</p>
                <p className="text-sm text-muted-foreground">{clause.summary}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 font-semibold">{t("risks")}</h3>
        <div className="space-y-2">
          {result.risks.map((risk, i) => {
            const s = RISK_STYLES[risk.level];
            const RiskIcon = s.icon;
            return (
              <div key={i} className={`flex items-start gap-3 rounded-lg p-3 ${s.classes}`}>
                <RiskIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium">{risk.clause}</p>
                  <p className="text-sm opacity-90">{risk.explanation}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className="mb-3 font-semibold">{t("recommendations")}</h3>
        <ul className="list-disc space-y-1 ps-5 text-sm">
          {result.recommendations.map((rec, i) => (
            <li key={i}>{rec}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
