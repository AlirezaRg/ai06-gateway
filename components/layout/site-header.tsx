import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "./locale-switcher";
import { ThemeToggle } from "./theme-toggle";
import { NotificationsBell } from "./notifications-bell";
import { UserMenu } from "./user-menu";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import {
  Home,
  Calculator,
  ClipboardList,
  Wallet,
  Wrench,
  FileSearch,
  LayoutDashboard,
  Building2,
} from "lucide-react";

export async function SiteHeader({ locale }: { locale: string }) {
  const t = await getTranslations("nav");
  const tApp = await getTranslations("app");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let role: "tenant" | "landlord" = "tenant";
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, full_name")
      .eq("id", user.id)
      .maybeSingle();
    if (profile?.role === "landlord") role = "landlord";
  }

  const tenantLinks = [
    { href: "/", label: t("home"), icon: Home },
    { href: "/dashboard", label: t("dashboard"), icon: LayoutDashboard, authOnly: true },
    { href: "/calculator", label: t("calculator"), icon: Calculator },
    { href: "/ejari", label: t("ejari"), icon: ClipboardList },
    { href: "/cheques", label: t("cheques"), icon: Wallet },
    { href: "/maintenance", label: t("maintenance"), icon: Wrench },
    { href: "/contract-review", label: t("contract"), icon: FileSearch },
  ];

  const landlordLinks = [
    { href: "/", label: t("home"), icon: Home },
    { href: "/dashboard", label: t("dashboard"), icon: LayoutDashboard, authOnly: true },
    { href: "/landlord/properties", label: t("properties"), icon: Building2, authOnly: true },
    { href: "/calculator", label: t("calculator"), icon: Calculator },
  ];

  const links = (user && role === "landlord" ? landlordLinks : tenantLinks).filter(
    (l) => !("authOnly" in l && l.authOnly) || user
  );

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg text-primary shrink-0">
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm">
            RS
          </span>
          <span className="hidden sm:inline">{tApp("name")}</span>
        </Link>
        <nav className="hidden md:flex items-center gap-1 overflow-x-auto">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1 shrink-0">
          <LocaleSwitcher />
          <ThemeToggle />
          {user ? (
            <>
              <NotificationsBell />
              <UserMenu locale={locale} email={user.email ?? null} fullName={null} />
            </>
          ) : (
            <div className="flex items-center gap-1">
              <Button asChild variant="ghost" size="sm">
                <Link href="/auth/login">{t("signIn")}</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/auth/signup">{t("signUp")}</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
      <nav className="flex md:hidden items-center gap-1 overflow-x-auto px-4 pb-2">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <Icon className="size-3.5" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
