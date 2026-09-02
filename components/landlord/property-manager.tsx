"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Plus, Building2 } from "lucide-react";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { DUBAI_AREAS, UNIT_TYPES, BEDROOM_OPTIONS } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";

type PropertyRow = Database["public"]["Tables"]["properties"]["Row"];
type TenancyRow = Database["public"]["Tables"]["tenancies"]["Row"];
type MaintenanceRow = Database["public"]["Tables"]["maintenance_requests"]["Row"];

const propertyFormSchema = z.object({
  address: z.string().min(3),
  area: z.enum(DUBAI_AREAS),
  unitType: z.enum(UNIT_TYPES),
  bedrooms: z.enum(BEDROOM_OPTIONS),
  sizeSqft: z.coerce.number().positive().optional().or(z.nan()),
});

type PropertyFormValues = z.infer<typeof propertyFormSchema>;

interface PropertyManagerProps {
  ownerId: string;
  initialProperties: PropertyRow[];
  tenanciesByProperty: Record<string, TenancyRow[]>;
  maintenanceByProperty: Record<string, MaintenanceRow[]>;
}

export function PropertyManager({
  ownerId,
  initialProperties,
  tenanciesByProperty,
  maintenanceByProperty,
}: PropertyManagerProps) {
  const t = useTranslations("landlord");
  const tCommon = useTranslations("common");
  const [properties, setProperties] = useState(initialProperties);
  const [open, setOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PropertyFormValues>({
    resolver: zodResolver(propertyFormSchema),
    defaultValues: { unitType: "apartment", bedrooms: "1" },
  });

  const area = watch("area");
  const unitType = watch("unitType");
  const bedrooms = watch("bedrooms");

  async function onSubmit(values: PropertyFormValues) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("properties")
      .insert({
        owner_id: ownerId,
        address: values.address,
        area: values.area,
        unit_type: values.unitType,
        bedrooms: values.bedrooms,
        size_sqft: Number.isNaN(values.sizeSqft) ? null : values.sizeSqft,
      })
      .select()
      .single();

    if (error || !data) {
      toast.error(error?.message ?? tCommon("error"));
      return;
    }

    setProperties((prev) => [data, ...prev]);
    reset({ address: "", unitType: "apartment", bedrooms: "1" });
    setOpen(false);
    toast.success(tCommon("save"));
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="size-4" aria-hidden="true" />
              {t("addProperty")}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("addProperty")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="address">{t("address")}</Label>
                <Input id="address" {...register("address")} aria-invalid={!!errors.address} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="area">{t("area")}</Label>
                  <Select value={area} onValueChange={(v) => setValue("area", v as PropertyFormValues["area"])}>
                    <SelectTrigger id="area">
                      <SelectValue />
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
                  <Select
                    value={unitType}
                    onValueChange={(v) => setValue("unitType", v as PropertyFormValues["unitType"])}
                  >
                    <SelectTrigger id="unitType">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {UNIT_TYPES.map((u) => (
                        <SelectItem key={u} value={u}>
                          {u}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bedrooms">{t("bedrooms")}</Label>
                  <Select
                    value={bedrooms}
                    onValueChange={(v) => setValue("bedrooms", v as PropertyFormValues["bedrooms"])}
                  >
                    <SelectTrigger id="bedrooms">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {BEDROOM_OPTIONS.map((b) => (
                        <SelectItem key={b} value={b}>
                          {b}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sizeSqft">{t("size")}</Label>
                  <Input id="sizeSqft" type="number" min={1} {...register("sizeSqft")} />
                </div>
              </div>
              <Button type="submit" className="w-full">
                {tCommon("save")}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {properties.length === 0 ? (
        <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-8 text-center text-muted-foreground">
          <Building2 className="size-8 opacity-40" aria-hidden="true" />
          <p>{t("empty")}</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {properties.map((property) => {
            const tenancies = tenanciesByProperty[property.id] ?? [];
            const maintenance = maintenanceByProperty[property.id] ?? [];
            return (
              <Card key={property.id}>
                <CardContent className="space-y-3 pt-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold">{property.address}</h3>
                    <Badge variant="outline">{property.area}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <Badge variant="secondary">{property.unit_type}</Badge>
                    <Badge variant="secondary">{property.bedrooms} BR</Badge>
                    {property.size_sqft && <Badge variant="secondary">{property.size_sqft} sqft</Badge>}
                  </div>

                  <div>
                    <p className="text-xs font-medium text-muted-foreground">{t("tenancies")}</p>
                    {tenancies.length === 0 ? (
                      <p className="text-xs text-muted-foreground">{t("noTenancies")}</p>
                    ) : (
                      <ul className="mt-1 space-y-1 text-xs">
                        {tenancies.map((tn) => (
                          <li key={tn.id}>
                            {t("rent")}: {tCommon("aed")} {tn.annual_rent} ·{" "}
                            {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(tn.start_date))}
                            {" – "}
                            {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(tn.end_date))}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-medium text-muted-foreground">{t("maintenanceRequests")}</p>
                    {maintenance.length === 0 ? (
                      <p className="text-xs text-muted-foreground">{t("noMaintenance")}</p>
                    ) : (
                      <ul className="mt-1 space-y-1 text-xs">
                        {maintenance.map((m) => (
                          <li key={m.id} className="flex items-center justify-between gap-2">
                            <span>{m.title}</span>
                            <Badge variant="outline">{m.status}</Badge>
                          </li>
                        ))}
                      </ul>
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
