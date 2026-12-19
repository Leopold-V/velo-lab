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
    // Mobile (< sm): wordmark + actions on the first row, nav as a second row so nothing overflows
    // at 375 px. From sm up: one 56 px row, as in the mockup.
    <header className="flex shrink-0 flex-wrap items-center gap-x-4 border-b border-line bg-surface px-4 sm:h-14 sm:flex-nowrap sm:gap-8 sm:px-10">
      <Link
        href="/"
        className="flex h-14 items-center font-display text-lg font-bold tracking-[0.18em] text-ink sm:h-auto"
      >
        VELO LAB
      </Link>
      <nav
        aria-label={t("nav.main")}
        className="order-last -mx-4 flex w-[calc(100%+2rem)] items-center gap-6 border-t border-line px-4 text-[15px] sm:order-none sm:mx-0 sm:w-auto sm:border-t-0 sm:px-0"
      >
        {NAV.map((item) => (
          <Link
            key={item.page}
            href={item.href}
            aria-current={active === item.page ? "page" : undefined}
            className={`flex h-11 items-center sm:h-auto ${
              active === item.page
                ? "border-b-2 border-signal pb-0.5 font-medium text-ink"
                : "text-ink-muted"
            }`}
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

/**
 * "Add my bike" entry point. On phones it is the one filled button in the header (the photo flow is
 * the app's main action, so it must never be hidden); from sm up it is a quiet text link (mockup).
 */
export function AddBikeLink() {
  const { t } = useI18n();
  return (
    <Link
      href="/add"
      aria-label={t("nav.addBike")}
      className="flex h-11 items-center gap-1.5 whitespace-nowrap rounded-md bg-ink px-3 text-sm font-semibold text-surface sm:bg-transparent sm:font-medium sm:text-ink-muted"
    >
      <span aria-hidden="true" className="sm:hidden">
        +
      </span>
      <span className="sm:hidden">{t("nav.addBikeShort")}</span>
      <span className="hidden sm:inline">{t("nav.addBike")}</span>
    </Link>
  );
}
