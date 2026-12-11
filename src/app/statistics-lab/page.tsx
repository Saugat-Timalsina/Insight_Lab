import type { Metadata } from "next";
import { StatisticsLab } from "@/features/statistics/statistics-lab";
export const metadata: Metadata = { title: "Statistics Lab" };
export default function Page() {
  return <StatisticsLab />;
}
