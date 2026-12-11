import type { Metadata } from "next";
import { ResearchReadiness } from "@/features/readiness/research-readiness";
export const metadata: Metadata = { title: "Research Readiness" };
export default function ReadinessPage() {
  return <ResearchReadiness />;
}
