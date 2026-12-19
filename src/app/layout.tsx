import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/archivo";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "Velo Lab",
  description: "Snap your bike, then try any upgrade before you spend a euro.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    {/* Light "minimal workshop" is the spec'd theme; dark tokens stay opt-in via data-theme. */}
      <html lang="en" data-theme="light" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
