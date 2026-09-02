"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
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
import { createClient } from "@/lib/supabase/client";
import { locales, localeNames } from "@/i18n/routing";
import type { ProfileRole } from "@/lib/supabase/types";

interface ProfileFormProps {
  userId: string;
  initialFullName: string;
  initialPhone: string;
  initialLocale: string;
  initialRole: ProfileRole;
}

export function ProfileForm({
  userId,
  initialFullName,
  initialPhone,
  initialLocale,
  initialRole,
}: ProfileFormProps) {
  const t = useTranslations("account");
  const [fullName, setFullName] = useState(initialFullName);
  const [phone, setPhone] = useState(initialPhone);
  const [preferredLocale, setPreferredLocale] = useState(initialLocale);
  const [role, setRole] = useState<ProfileRole>(initialRole);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName,
        phone,
        preferred_locale: preferredLocale,
        role,
      })
      .eq("id", userId);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("saved"));
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="fullName">{t("fullName")}</Label>
        <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="phone">{t("phone")}</Label>
        <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="preferredLocale">{t("preferredLocale")}</Label>
        <Select value={preferredLocale} onValueChange={setPreferredLocale}>
          <SelectTrigger id="preferredLocale">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {locales.map((l) => (
              <SelectItem key={l} value={l}>
                {localeNames[l]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="role">{t("role")}</Label>
        <Select value={role} onValueChange={(v) => setRole(v as ProfileRole)}>
          <SelectTrigger id="role">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="tenant">Tenant</SelectItem>
            <SelectItem value="landlord">Landlord</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" disabled={saving}>
        {t("save")}
      </Button>
    </form>
  );
}
