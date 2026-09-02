"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { DocumentUploadItem } from "./document-upload-item";
import { ejariDetailsSchema, type EjariDetailsFormValues } from "@/lib/schemas";
import {
  EJARI_REQUIRED_DOCUMENTS,
  getEjariProgress,
  type EjariDocumentKey,
  type EjariDocuments,
  type EjariTaskDetails,
} from "@/lib/ejari";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";

type EjariTaskRow = Database["public"]["Tables"]["ejari_tasks"]["Row"];

export function EjariWizard() {
  const t = useTranslations("ejari");
  const tCommon = useTranslations("common");

  const [userId, setUserId] = useState<string | null>(null);
  const [task, setTask] = useState<EjariTaskRow | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setHydrated(true);
        return;
      }
      setUserId(user.id);

      const { data: existing } = await supabase
        .from("ejari_tasks")
        .select("*")
        .eq("tenant_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existing) {
        setTask(existing);
      } else {
        const { data: created } = await supabase
          .from("ejari_tasks")
          .insert({ tenant_id: user.id, status: "not_started", documents: {} })
          .select()
          .single();
        setTask(created ?? null);
      }
      setHydrated(true);
    }
    load();
  }, []);

  const details: EjariTaskDetails = {
    propertyAddress: task?.property_address ?? undefined,
    landlordName: task?.landlord_name ?? undefined,
    tenantName: task?.tenant_name ?? undefined,
    rentAmount: task?.rent_amount ?? undefined,
    startDate: task?.start_date ?? undefined,
    endDate: task?.end_date ?? undefined,
  };
  const documents = (task?.documents ?? {}) as EjariDocuments;
  const submitted = task?.status === "submitted" || task?.status === "completed";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EjariDetailsFormValues>({
    resolver: zodResolver(ejariDetailsSchema),
    values: details as EjariDetailsFormValues,
  });

  const progress = getEjariProgress({ details, documents, submitted });

  async function saveDetails(values: EjariDetailsFormValues) {
    if (!task) return;
    const supabase = createClient();
    const { data: updated, error } = await supabase
      .from("ejari_tasks")
      .update({
        property_address: values.propertyAddress,
        landlord_name: values.landlordName,
        tenant_name: values.tenantName,
        rent_amount: values.rentAmount,
        start_date: values.startDate,
        end_date: values.endDate,
        status: task.status === "not_started" ? "in_progress" : task.status,
      })
      .eq("id", task.id)
      .select()
      .single();

    if (error || !updated) {
      toast.error(error?.message ?? tCommon("error"));
      return;
    }
    setTask(updated);
    toast.success(tCommon("save"));
  }

  async function handleUpload(key: EjariDocumentKey, file: File) {
    if (!task) return;
    const supabase = createClient();
    try {
      const path = `${userId ?? "anonymous"}/${key}-${Date.now()}-${file.name}`;
      const { error } = await supabase.storage
        .from("ejari-documents")
        .upload(path, file, { upsert: true });
      if (error) throw error;

      const nextDocuments = { ...documents, [key]: path };
      const { data: updated } = await supabase
        .from("ejari_tasks")
        .update({
          documents: nextDocuments,
          status: task.status === "not_started" ? "in_progress" : task.status,
        })
        .eq("id", task.id)
        .select()
        .single();
      if (updated) setTask(updated);
      toast.success(tCommon("upload"));
    } catch {
      toast.error(tCommon("error"));
    }
  }

  async function handleRemove(key: EjariDocumentKey) {
    if (!task) return;
    const supabase = createClient();
    const nextDocuments = { ...documents };
    delete nextDocuments[key];
    const { data: updated } = await supabase
      .from("ejari_tasks")
      .update({ documents: nextDocuments })
      .eq("id", task.id)
      .select()
      .single();
    if (updated) setTask(updated);
  }

  async function handleSubmitTask() {
    if (!task) return;
    const supabase = createClient();
    const { data: updated, error } = await supabase
      .from("ejari_tasks")
      .update({ status: "submitted" })
      .eq("id", task.id)
      .select()
      .single();
    if (error || !updated) {
      toast.error(error?.message ?? tCommon("error"));
      return;
    }
    setTask(updated);
    toast.success(t("status.submitted"));
  }

  if (!hydrated) {
    return <div className="h-64 animate-pulse rounded-xl bg-muted" />;
  }

  return (
    <div className="space-y-8">
      <div>
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-medium">{t(`steps.${progress.currentStep}`)}</span>
          <span className="text-muted-foreground">
            {t("progress", { completed: progress.completedSteps, total: progress.totalSteps })}
          </span>
        </div>
        <Progress value={progress.percent} />
      </div>

      {/* Document checklist */}
      <Card>
        <CardContent className="space-y-4 pt-2">
          <h2 className="font-semibold">{t("checklist.title")}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {EJARI_REQUIRED_DOCUMENTS.map((key) => (
              <DocumentUploadItem
                key={key}
                docKey={key}
                uploaded={Boolean(documents[key])}
                onUpload={handleUpload}
                onRemove={handleRemove}
              />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Tenancy details form */}
      <Card>
        <CardContent className="pt-2">
          <form onSubmit={handleSubmit(saveDetails)} className="space-y-4" noValidate>
            <h2 className="font-semibold">{t("steps.details")}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="propertyAddress">{t("form.propertyAddress")}</Label>
                <Input id="propertyAddress" {...register("propertyAddress")} aria-invalid={!!errors.propertyAddress} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="landlordName">{t("form.landlordName")}</Label>
                <Input id="landlordName" {...register("landlordName")} aria-invalid={!!errors.landlordName} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tenantName">{t("form.tenantName")}</Label>
                <Input id="tenantName" {...register("tenantName")} aria-invalid={!!errors.tenantName} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rentAmount">{t("form.rentAmount")}</Label>
                <Input id="rentAmount" type="number" min={1} {...register("rentAmount")} aria-invalid={!!errors.rentAmount} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="startDate">{t("form.startDate")}</Label>
                <Input id="startDate" type="date" {...register("startDate")} aria-invalid={!!errors.startDate} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="endDate">{t("form.endDate")}</Label>
                <Input id="endDate" type="date" {...register("endDate")} aria-invalid={!!errors.endDate} />
              </div>
            </div>
            <Button type="submit">{tCommon("save")}</Button>
          </form>
        </CardContent>
      </Card>

      {/* Review & submit */}
      <Card>
        <CardContent className="space-y-4 pt-2">
          <h2 className="font-semibold">{t("steps.review")}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={progress.completedSteps >= 5 ? "default" : "secondary"}>
              {t(`status.${submitted ? "submitted" : "not_started"}`)}
            </Badge>
          </div>
          <Button
            onClick={handleSubmitTask}
            disabled={progress.currentStep !== "review" && !submitted}
            className="gap-2"
          >
            <CheckCircle2 className="size-4" aria-hidden="true" />
            {tCommon("submit")}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
