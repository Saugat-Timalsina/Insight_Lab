import type { Metadata } from "next";
import "./globals.css";
import { DatasetProvider, DatasetSessionBar } from "@/features/dataset/session-provider";
import { ReadinessProvider } from "@/features/readiness/session-provider";
import { EvidenceProvider } from "@/features/evidence/session-provider";
import { SiteHeader } from "@/components/navigation/site-header";
import { SiteFooter } from "@/components/navigation/site-footer";
export const metadata: Metadata = {
  title: {
    default: "InsightLab — Think critically. Analyze confidently.",
    template: "%s | InsightLab",
  },
  description:
    "A research intelligence and data literacy platform in development. Understand data, question patterns, and build defensible research.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <DatasetProvider>
          <EvidenceProvider>
            <ReadinessProvider>
              <SiteHeader />
              <DatasetSessionBar />
              <main id="main" tabIndex={-1}>
                {children}
              </main>
              <SiteFooter />
            </ReadinessProvider>
          </EvidenceProvider>
        </DatasetProvider>
      </body>
    </html>
  );
}
