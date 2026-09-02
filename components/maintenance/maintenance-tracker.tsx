"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertTriangle, Plus, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  maintenanceRequestSchema,
  type MaintenanceRequestFormValues,
} from "@/lib/schemas";
import {
  computeSlaDueAt,
  getSlaState,
  getSlaHoursRemaining,
  canTransition,
  type MaintenanceStatus,
} from "@/lib/maintenance";
import {
  MAINTENANCE_CATEGORIES,
  MAINTENANCE_PRIORITIES,
} from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";

type MaintenanceRow = Database["public"]["Tables"]["maintenance_requests"]["Row"];

const STATUS_ORDER: MaintenanceStatus[] = ["open", "in_progress", "done"];

const PRIORITY_VARIANT: Record<
  (typeof MAINTENANCE_PRIORITIES)[number],
  "default" | "secondary" | "destructive" | "outline"
> = {
  low: "secondary",
  medium: "outline",
  high: "default",
  urgent: "destructive",
};

export function MaintenanceTracker() {
  const t = useTranslations("maintenance");
  const tCommon = useTranslations("common");

  const [requests, setRequests] = useState<MaintenanceRow[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [, forceTick] = useState(0);

  // Re-render periodically so SLA timers stay live.
  useEffect(() => {
    const id = setInterval(() => forceTick((n) => n + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoaded(true);
        return;
      }
      setUserId(user.id);
      const { data } = await supabase
        .from("maintenance_requests")
        .select("*")
        .eq("tenant_id", user.id)
        .order("created_at", { ascending: false });
      setRequests(data ?? []);
      setLoaded(true);
    }
    load();
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<MaintenanceRequestFormValues>({
    resolver: zodResolver(maintenanceRequestSchema),
    defaultValues: { priority: "medium", category: "other" },
  });

  const category = watch("category");
  const priority = watch("priority");

  async function onSubmit(values: MaintenanceRequestFormValues) {
    if (!userId) {
      toast.error(tCommon("error"));
      return;
    }
    const supabase = createClient();
    const createdAt = new Date();
    const slaDueAt = computeSlaDueAt(createdAt, values.priority);

    const { data, error } = await supabase
      .from("maintenance_requests")
      .insert({
        tenant_id: userId,
        title: values.title,
        description: values.description || null,
        category: values.category,
        priority: values.priority,
        status: "open",
        photo_urls: [],
        sla_due_at: slaDueAt.toISOString(),
      })
      .select()
      .single();

    if (error || !data) {
      toast.error(error?.message ?? tCommon("error"));
      return;
    }

    setRequests((prev) => [data, ...prev]);
    reset({ title: "", description: "", category: "other", priority: "medium" });
    setOpen(false);
    toast.success(t("list.newRequest"));
  }

  async function advanceStatus(request: MaintenanceRow) {
    const nextIndex = STATUS_ORDER.indexOf(request.status as MaintenanceStatus) + 1;
    const next = STATUS_ORDER[nextIndex];
    if (!next || !canTransition(request.status as MaintenanceStatus, next)) return;

    const supabase = createClient();
    const { error } = await supabase
      .from("maintenance_requests")
      .update({ status: next })
      .eq("id", request.id);

    if (error) {
      toast.error(error.message);
      return;
    }

    setRequests((prev) =>
      prev.map((r) => (r.id === request.id ? { ...r, status: next } : r))
    );
  }

  async function handlePhotoUpload(id: string, file: File) {
    const supabase = createClient();
    try {
      const path = `${userId ?? "anonymous"}/${id}-${Date.now()}-${file.name}`;
      const { error } = await supabase.storage
        .from("maintenance-photos")
        .upload(path, file, { upsert: true });
      if (error) throw error;

      const current = requests.find((r) => r.id === id);
      const nextPhotoUrls = [...(current?.photo_urls ?? []), path];

      await supabase
        .from("maintenance_requests")
        .update({ photo_urls: nextPhotoUrls })
        .eq("id", id);

      setRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, photo_urls: nextPhotoUrls } : r))
      );
    } catch {
      toast.error(tCommon("error"));
    }
  }

  if (!loaded) {
    return <div className="h-64 animate-pulse rounded-xl bg-muted" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="size-4" aria-hidden="true" />
              {t("list.newRequest")}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("list.newRequest")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="title">{t("form.title")}</Label>
                <Input id="title" {...register("title")} aria-invalid={!!errors.title} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="description">{t("form.description")}</Label>
                <Textarea id="description" rows={3} {...register("description")} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="category">{t("form.category")}</Label>
                  <Select value={category} onValueChange={(v) => setValue("category", v as MaintenanceRequestFormValues["category"])}>
                    <SelectTrigger id="category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MAINTENANCE_CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {t(`categories.${c}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="priority">{t("form.priority")}</Label>
                  <Select value={priority} onValueChange={(v) => setValue("priority", v as MaintenanceRequestFormValues["priority"])}>
                    <SelectTrigger id="priority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MAINTENANCE_PRIORITIES.map((p) => (
                        <SelectItem key={p} value={p}>
                          {t(`priority.${p}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button type="submit" className="w-full">
                {t("form.submit")}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {requests.length === 0 ? (
        <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-8 text-center text-muted-foreground">
          <Wrench className="size-8 opacity-40" aria-hidden="true" />
          <p>{t("list.empty")}</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {requests.map((request) => {
            const priority = request.priority as (typeof MAINTENANCE_PRIORITIES)[number];
            const status = request.status as MaintenanceStatus;
            const slaState = getSlaState({
              createdAt: request.created_at,
              priority,
              status,
            });
            const hoursRemaining = getSlaHoursRemaining({
              createdAt: request.created_at,
              priority,
            });

            return (
              <Card key={request.id}>
                <CardContent className="space-y-3 pt-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold">{request.title}</h3>
                    <Badge variant={PRIORITY_VARIANT[priority]}>
                      {t(`priority.${priority}`)}
                    </Badge>
                  </div>
                  {request.description && (
                    <p className="text-sm text-muted-foreground">{request.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge variant="outline">{t(`categories.${request.category}`)}</Badge>
                    <Badge variant="secondary">{t(`status.${status}`)}</Badge>
                  </div>

                  {status !== "done" && (
                    <div
                      className={`flex items-center gap-2 rounded-md p-2 text-xs ${
                        slaState === "breached"
                          ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
                          : slaState === "at_risk"
                          ? "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                          : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      }`}
                    >
                      <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {t(`sla.${slaState === "within_sla" ? "withinSla" : slaState === "at_risk" ? "atRisk" : "breached"}`)}
                        {" · "}
                        {t("sla.hoursRemaining", { hours: hoursRemaining })}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <label className="text-xs">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handlePhotoUpload(request.id, file);
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={(e) => (e.currentTarget.previousSibling as HTMLInputElement)?.click()}
                      >
                        {t("form.photos")} ({request.photo_urls.length})
                      </Button>
                    </label>
                    {status !== "done" && (
                      <Button size="sm" onClick={() => advanceStatus(request)}>
                        {tCommon("next")}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
