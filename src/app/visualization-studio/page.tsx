import type { Metadata } from "next";
import { VisualizationStudio } from "@/features/visualization/visualization-studio";
export const metadata: Metadata = { title: "Visualization Studio" };
export default function Page() {
  return <VisualizationStudio />;
}
