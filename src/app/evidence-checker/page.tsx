import type { Metadata } from "next";
import { EvidenceChecker } from "@/features/evidence/evidence-checker";
export const metadata: Metadata = { title: "Evidence Checker" };
export default function EvidencePage() {
  return <EvidenceChecker />;
}
