import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "./locale-switcher";
import { Home, Calculator, ClipboardList, Wallet, Wrench, FileSearch } from "lucide-react";

export function SiteHeader() {
  const t = useTranslations("nav");
  const tApp = useTranslations("app");

  const links = [
    { href: "/", label: t("home"), icon: Home },
    { href: "/calculator", label: t("calculator"), icon: Calculator },
    { href: "/ejari", label: t("ejari"), icon: ClipboardList },
    { href: "/cheques", label: t("cheques"), icon: Wallet },
    { href: "/maintenance", label: t("maintenance"), icon: Wrench },
    { href: "/contract-review", label: t("contract"), icon: FileSearch },
  ];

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
        <div className="flex items-center gap-2 shrink-0">
          <LocaleSwitcher />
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
