"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { chequePlanFormSchema, type ChequePlanFormValues } from "@/lib/schemas";
import {
  generateChequePlan,
  getChequeStatus,
  groupChequesByMonth,
  type ChequeStatus,
} from "@/lib/cheques";
import { CHEQUE_PLAN_TYPES } from "@/lib/constants";
import { Wallet } from "lucide-react";

function formatAed(amount: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(
    Math.round(amount)
  );
}

const STATUS_VARIANT: Record<ChequeStatus, "default" | "secondary" | "destructive" | "outline"> = {
  upcoming: "secondary",
  due_soon: "default",
  paid: "outline",
  overdue: "destructive",
  bounced: "destructive",
};

export function ChequePlanner() {
  const t = useTranslations("cheques");
  const tCommon = useTranslations("common");

  const [plan, setPlan] = useState<
    { chequeNumber: number; amount: number; dueDate: Date }[] | null
  >(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ChequePlanFormValues>({
    resolver: zodResolver(chequePlanFormSchema),
    defaultValues: { planType: 4 },
  });

  const planType = watch("planType");

  function onSubmit(values: ChequePlanFormValues) {
    const cheques = generateChequePlan({
      annualRent: values.annualRent,
      planType: values.planType as 1 | 2 | 4,
      firstDueDate: values.firstDueDate,
    });
    setPlan(cheques);
  }

  const grouped = useMemo(() => {
    if (!plan) return [];
    return groupChequesByMonth(plan);
  }, [plan]);

  return (
    <div className="space-y-8">
      <Card>
        <CardContent className="pt-2">
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-3" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="annualRent">{t("form.annualRent")}</Label>
              <Input id="annualRent" type="number" min={1} {...register("annualRent")} aria-invalid={!!errors.annualRent} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="planType">{t("form.planType")}</Label>
              <Select
                value={String(planType ?? 4)}
                onValueChange={(v) => setValue("planType", Number(v) as ChequePlanFormValues["planType"])}
              >
                <SelectTrigger id="planType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHEQUE_PLAN_TYPES.map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {t(`planTypes.${n}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="firstDueDate">{t("form.firstDueDate")}</Label>
              <Input id="firstDueDate" type="date" {...register("firstDueDate")} aria-invalid={!!errors.firstDueDate} />
            </div>
            <div className="sm:col-span-3">
              <Button type="submit" className="gap-2">
                <Wallet className="size-4" aria-hidden="true" />
                {t("form.generate")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {plan && (
        <div className="space-y-6">
          <Card>
            <CardContent className="overflow-x-auto pt-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("table.cheque")}</TableHead>
                    <TableHead>{t("table.amount")}</TableHead>
                    <TableHead>{t("table.dueDate")}</TableHead>
                    <TableHead>{t("table.status")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {plan.map((cheque) => {
                    const status = getChequeStatus({ dueDate: cheque.dueDate, paid: false });
                    return (
                      <TableRow key={cheque.chequeNumber}>
                        <TableCell>#{cheque.chequeNumber}</TableCell>
                        <TableCell>
                          {tCommon("aed")} {formatAed(cheque.amount)}
                        </TableCell>
                        <TableCell>
                          {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(cheque.dueDate)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={STATUS_VARIANT[status]}>{t(`status.${status}`)}</Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div>
            <h2 className="mb-3 font-semibold">{t("calendar.title")}</h2>
            <p className="mb-4 text-sm text-muted-foreground">{t("calendar.description")}</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {grouped.map(({ month, cheques }) => (
                <Card key={month}>
                  <CardContent className="pt-2">
                    <p className="text-sm font-semibold">
                      {new Intl.DateTimeFormat(undefined, { year: "numeric", month: "long" }).format(
                        new Date(`${month}-01`)
                      )}
                    </p>
                    {cheques.map((c) => (
                      <p key={c.chequeNumber} className="mt-1 text-xs text-muted-foreground">
                        #{c.chequeNumber} · {tCommon("aed")} {formatAed(c.amount)}
                      </p>
                    ))}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
