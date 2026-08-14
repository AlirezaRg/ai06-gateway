"use client";

import { useTranslations } from "next-intl";
import { CheckCircle2, XCircle, AlertTriangle, Share2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { ReraCalculationResult } from "@/lib/rera";
import { toast } from "sonner";

function formatAed(amount: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(
    Math.round(amount)
  );
}

export function ReraResultCard({
  result,
}: {
  result: ReraCalculationResult;
}) {
  const t = useTranslations("calculator.result");
  const tCommon = useTranslations("common");

  const isLegal = result.verdict === "legal";
  const isNoticeInvalid = result.verdict === "notice_invalid";

  const verdictConfig = isLegal
    ? {
        icon: CheckCircle2,
        label: t("legal"),
        classes: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-900",
      }
    : isNoticeInvalid
    ? {
        icon: AlertTriangle,
        label: t("noticeInvalid"),
        classes: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-900",
      }
    : {
        icon: XCircle,
        label: t("illegal"),
        classes: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-900",
      };

  const Icon = verdictConfig.icon;

  async function handleShare() {
    const text = `${t("shareCard.title")}: ${
      isLegal ? t("legal") : t("illegal")
    } — ${tCommon("aed")} ${formatAed(result.maxLegalAnnualRent)} ${t(
      "maxLegalRent"
    )}. ${t("shareCard.footer")}`;

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        // user cancelled or share failed — fall through to clipboard
      }
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      toast.success(tCommon("share"));
    }
  }

  return (
    <div className="space-y-4" data-testid="rera-result-card">
      <div className={`flex items-center gap-3 rounded-xl border p-4 ${verdictConfig.classes}`}>
        <Icon className="size-6 shrink-0" aria-hidden="true" />
        <p className="font-semibold">{verdictConfig.label}</p>
      </div>

      <Card>
        <CardContent className="grid gap-4 pt-2 sm:grid-cols-2">
          <Stat label={t("marketAverage")} value={`${tCommon("aed")} ${formatAed(result.shareCard.marketAverageRent)}`} />
          <Stat label={t("maxIncreasePercent")} value={`${result.maxIncreasePercent}%`} />
          <Stat label={t("maxLegalRent")} value={`${tCommon("aed")} ${formatAed(result.maxLegalAnnualRent)}`} highlight />
          <Stat label={t("allowedIncreaseAmount")} value={`${tCommon("aed")} ${formatAed(result.allowedIncreaseAmount)}`} />
          <Stat label={t("proposedIncreaseAmount")} value={`${tCommon("aed")} ${formatAed(result.proposedIncreaseAmount)}`} />
          <Stat label={t("proposedIncreasePercent")} value={`${result.proposedIncreasePercent}%`} />
          {result.noticePeriod.provided && (
            <Stat
              label={t("noticePeriodDays")}
              value={`${result.noticePeriod.daysGiven} ${tCommon("days")}`}
            />
          )}
          <Stat label={t("noticePeriodRequired")} value={`${result.noticePeriod.daysRequired} ${tCommon("days")}`} />
        </CardContent>
      </Card>

      {result.band !== "at_or_above_market" ? (
        <p className="text-sm text-muted-foreground">
          {t("belowMarketBy", { percent: result.belowMarketPercent })}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">{t("aboveOrAtMarket")}</p>
      )}

      {!result.noticePeriod.provided && (
        <p className="text-sm text-muted-foreground">{t("noticePeriodMissing")}</p>
      )}

      <Button onClick={handleShare} variant="outline" className="gap-2">
        <Share2 className="size-4" aria-hidden="true" />
        {t("shareCard.cta")}
      </Button>

      <p className="text-xs text-muted-foreground">{t("disclaimer")}</p>
    </div>
  );
}

function Stat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={highlight ? "text-lg font-bold text-primary" : "font-medium"}>{value}</p>
    </div>
  );
}
