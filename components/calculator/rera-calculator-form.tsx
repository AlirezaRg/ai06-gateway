"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { reraCalculatorFormSchema, type ReraCalculatorFormValues } from "@/lib/schemas";
import { calculateReraIncrease, type ReraCalculationResult } from "@/lib/rera";
import { findClosestMarketAverageRent } from "@/lib/area-prices";
import { DUBAI_AREAS, UNIT_TYPES, BEDROOM_OPTIONS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { ReraResultCard } from "./rera-result-card";
import { Calculator } from "lucide-react";

export function ReraCalculatorForm() {
  const t = useTranslations("calculator.form");
  const tCommon = useTranslations("common");
  const [result, setResult] = useState<ReraCalculationResult | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ReraCalculatorFormValues>({
    resolver: zodResolver(reraCalculatorFormSchema),
    defaultValues: {
      area: undefined,
      unitType: undefined,
      bedrooms: undefined,
      noticeDate: "",
    },
  });

  const area = watch("area");
  const unitType = watch("unitType");
  const bedrooms = watch("bedrooms");

  function onSubmit(values: ReraCalculatorFormValues) {
    const marketAverageRent = findClosestMarketAverageRent({
      area: values.area,
      unitType: values.unitType,
      bedrooms: values.bedrooms,
    });

    if (marketAverageRent === null) {
      return;
    }

    const calc = calculateReraIncrease({
      currentAnnualRent: values.currentAnnualRent,
      proposedAnnualRent: values.proposedAnnualRent,
      marketAverageRent,
      contractExpiryDate: values.contractExpiryDate,
      noticeDate: values.noticeDate || null,
    });

    setResult(calc);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <Card>
        <CardContent className="pt-2">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="currentAnnualRent">{t("currentRent")}</Label>
                <Input
                  id="currentAnnualRent"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  step="1"
                  {...register("currentAnnualRent")}
                  aria-invalid={!!errors.currentAnnualRent}
                />
                <p className="text-xs text-muted-foreground">{t("currentRentHelp")}</p>
                {errors.currentAnnualRent && (
                  <p className="text-xs text-destructive">{tCommon("required")}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="proposedAnnualRent">{t("proposedRent")}</Label>
                <Input
                  id="proposedAnnualRent"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  step="1"
                  {...register("proposedAnnualRent")}
                  aria-invalid={!!errors.proposedAnnualRent}
                />
                <p className="text-xs text-muted-foreground">{t("proposedRentHelp")}</p>
                {errors.proposedAnnualRent && (
                  <p className="text-xs text-destructive">{tCommon("required")}</p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="area">{t("area")}</Label>
                <Select value={area} onValueChange={(v) => setValue("area", v as ReraCalculatorFormValues["area"], { shouldValidate: true })}>
                  <SelectTrigger id="area" aria-invalid={!!errors.area}>
                    <SelectValue placeholder={t("areaPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    {DUBAI_AREAS.map((a) => (
                      <SelectItem key={a} value={a}>
                        {a}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="unitType">{t("unitType")}</Label>
                <Select value={unitType} onValueChange={(v) => setValue("unitType", v as ReraCalculatorFormValues["unitType"], { shouldValidate: true })}>
                  <SelectTrigger id="unitType" aria-invalid={!!errors.unitType}>
                    <SelectValue placeholder={t("unitTypePlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    {UNIT_TYPES.map((u) => (
                      <SelectItem key={u} value={u}>
                        {t(`unitTypes.${u}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bedrooms">{t("bedrooms")}</Label>
                <Select value={bedrooms} onValueChange={(v) => setValue("bedrooms", v as ReraCalculatorFormValues["bedrooms"], { shouldValidate: true })}>
                  <SelectTrigger id="bedrooms" aria-invalid={!!errors.bedrooms}>
                    <SelectValue placeholder={t("bedroomsPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    {BEDROOM_OPTIONS.map((b) => (
                      <SelectItem key={b} value={b}>
                        {t(`bedroomOptions.${b}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="contractExpiryDate">{t("expiryDate")}</Label>
                <Input
                  id="contractExpiryDate"
                  type="date"
                  {...register("contractExpiryDate")}
                  aria-invalid={!!errors.contractExpiryDate}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="noticeDate">{t("noticeDate")}</Label>
                <Input id="noticeDate" type="date" {...register("noticeDate")} />
                <p className="text-xs text-muted-foreground">{t("noticeDateHelp")}</p>
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full gap-2" disabled={isSubmitting}>
              <Calculator className="size-4" aria-hidden="true" />
              {t("calculate")}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div>
        {result ? (
          <ReraResultCard result={result} />
        ) : (
          <div className="flex h-full min-h-[240px] items-center justify-center rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            <Calculator className="mx-auto mb-3 size-8 opacity-40" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}
