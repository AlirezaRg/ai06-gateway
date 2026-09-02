"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRole } from "@/lib/supabase/types";

export interface AuthActionState {
  error?: string;
}

export async function loginAction(
  locale: string,
  next: string | undefined,
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
  }

  redirect(next && next.startsWith("/") ? next : `/${locale}/dashboard`);
}

export async function signupAction(
  locale: string,
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("fullName") ?? "");
  const role = (String(formData.get("role") ?? "tenant") as ProfileRole) ?? "tenant";

  const supabase = await createClient();
  const { error, data } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, role },
    },
  });

  if (error) {
    return { error: error.message };
  }

  // If email confirmation is required there is no session yet — send the
  // user to login with a notice instead of the dashboard.
  if (!data.session) {
    redirect(`/${locale}/auth/login?confirm=1`);
  }

  redirect(`/${locale}/dashboard`);
}

export async function logoutAction(locale: string) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(`/${locale}`);
}

export async function signInWithGoogleAction(locale: string) {
  const supabase = await createClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${siteUrl}/auth/callback?locale=${locale}`,
    },
  });

  if (error || !data.url) {
    redirect(`/${locale}/auth/login?error=oauth`);
  }

  redirect(data.url);
}
