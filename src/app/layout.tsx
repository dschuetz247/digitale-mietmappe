import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { IndexedDBGuard } from "@/components/indexeddb-guard";
import { AppHeader } from "@/components/app-chrome";
import { AuroraBackground } from "@/components/aurora-background";
import { DemoSweep } from "@/components/demo-sweep";
import { de } from "@/lib/strings/de";
import "./globals.css";

// Self-hosted: next/font downloads both faces at build time and serves
// them from this app's own origin, so no visitor's browser ever requests
// them from Google (visual-design/spec.md). Inter sets the body, Space
// Grotesk the headings and numerals (aurora-glass-redesign).
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: de.meta.title,
  description: de.meta.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="de"
      className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AuroraBackground />
        <IndexedDBGuard>
          <DemoSweep />
          <AppHeader />
          {children}
        </IndexedDBGuard>
      </body>
    </html>
  );
}
