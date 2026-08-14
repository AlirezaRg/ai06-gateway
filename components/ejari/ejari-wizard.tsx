"use client";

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
import { useLocalStorage } from "@/hooks/use-local-storage";
import { ejariDetailsSchema, type EjariDetailsFormValues } from "@/lib/schemas";
import {
  EJARI_REQUIRED_DOCUMENTS,
  getEjariProgress,
  type EjariDocumentKey,
  type EjariDocuments,
  type EjariTaskDetails,
} from "@/lib/ejari";
import { createClient } from "@/lib/supabase/client";

interface EjariState {
  details: EjariTaskDetails;
  documents: EjariDocuments;
  submitted: boolean;
}

const INITIAL_STATE: EjariState = {
  details: {},
  documents: {},
  submitted: false,
};

export function EjariWizard() {
  const t = useTranslations("ejari");
  const tCommon = useTranslations("common");

  const [state, setState, hydrated] = useLocalStorage<EjariState>(
    "rentsmart-ejari-task",
    INITIAL_STATE
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EjariDetailsFormValues>({
    resolver: zodResolver(ejariDetailsSchema),
    values: state.details as EjariDetailsFormValues,
  });

  const progress = getEjariProgress(state);

  function saveDetails(values: EjariDetailsFormValues) {
    setState((prev) => ({ ...prev, details: values }));
    toast.success(tCommon("save"));
  }

  async function handleUpload(key: EjariDocumentKey, file: File) {
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const path = `${user?.id ?? "anonymous"}/${key}-${Date.now()}-${file.name}`;
      const { error } = await supabase.storage
        .from("ejari-documents")
        .upload(path, file, { upsert: true });

      if (error) throw error;

      setState((prev) => ({
        ...prev,
        documents: { ...prev.documents, [key]: path },
      }));
      toast.success(tCommon("upload"));
    } catch {
      // Fall back to local-only tracking (e.g. Supabase not configured yet).
      setState((prev) => ({
        ...prev,
        documents: { ...prev.documents, [key]: `local:${file.name}` },
      }));
      toast.success(tCommon("upload"));
    }
  }

  function handleRemove(key: EjariDocumentKey) {
    setState((prev) => {
      const documents = { ...prev.documents };
      delete documents[key];
      return { ...prev, documents };
    });
  }

  function handleSubmitTask() {
    setState((prev) => ({ ...prev, submitted: true }));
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
                uploaded={Boolean(state.documents[key])}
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
              {t(`status.${state.submitted ? "submitted" : "not_started"}`)}
            </Badge>
          </div>
          <Button
            onClick={handleSubmitTask}
            disabled={progress.currentStep !== "review" && !state.submitted}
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
