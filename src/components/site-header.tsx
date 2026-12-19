"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { LanguageToggle, useI18n, type MessageKey } from "@/lib/i18n";

export type SitePage = "garage" | "catalog" | "compare" | "add" | "review";

const NAV: { page: SitePage; href: string; labelKey: MessageKey }[] = [
  { page: "garage", href: "/", labelKey: "nav.garage" },
  { page: "catalog", href: "/catalog", labelKey: "nav.catalog" },
  { page: "compare", href: "/compare", labelKey: "nav.compare" },
];

/** Shared header (mockup direction A): wordmark, real nav links, language toggle. */
export function SiteHeader({ active, children }: { active: SitePage; children?: ReactNode }) {
  const { t } = useI18n();
  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b border-line bg-surface px-4 sm:gap-8 sm:px-10">
      <Link href="/" className="font-display text-lg font-bold tracking-[0.18em] text-ink">
        VELO LAB
      </Link>
      <nav aria-label={t("nav.main")} className="flex items-center gap-4 text-[15px] sm:gap-6">
        {NAV.map((item) => (
          <Link
            key={item.page}
            href={item.href}
            aria-current={active === item.page ? "page" : undefined}
            className={
              active === item.page
                ? "border-b-2 border-signal pb-0.5 font-medium text-ink"
                : "text-ink-muted"
            }
          >
            {t(item.labelKey)}
          </Link>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-2">
        {children}
        <LanguageToggle />
      </div>
    </header>
  );
}
