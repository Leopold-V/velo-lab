import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/archivo";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Velo Lab",
  description:
    "Photographiez votre vélo, puis essayez chaque amélioration avant de dépenser un euro.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // Light "minimal workshop" is the spec'd theme; dark tokens stay opt-in via data-theme.
  return (
    <html lang="fr" data-theme="light" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
