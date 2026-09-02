"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { loginAction, signInWithGoogleAction, type AuthActionState } from "@/lib/actions/auth";

export function LoginForm({
  locale,
  next,
  showConfirmNotice,
}: {
  locale: string;
  next?: string;
  showConfirmNotice?: boolean;
}) {
  const t = useTranslations("auth");
  const boundAction = loginAction.bind(null, locale, next);
  const [state, formAction, pending] = useActionState<AuthActionState, FormData>(
    boundAction,
    {}
  );

  return (
    <div className="space-y-6">
      {showConfirmNotice && (
        <Alert>
          <AlertDescription>{t("confirmEmailNotice")}</AlertDescription>
        </Alert>
      )}
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <form action={formAction} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="email">{t("email")}</Label>
          <Input id="email" name="email" type="email" required autoComplete="email" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">{t("password")}</Label>
          <Input id="password" name="password" type="password" required autoComplete="current-password" />
        </div>
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? t("signingIn") : t("signIn")}
        </Button>
      </form>
      <form action={signInWithGoogleAction.bind(null, locale)}>
        <Button type="submit" variant="outline" className="w-full">
          {t("continueWithGoogle")}
        </Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        {t("noAccount")}{" "}
        <Link href="/auth/signup" className="font-medium text-primary hover:underline">
          {t("signUp")}
        </Link>
      </p>
    </div>
  );
}
