import type { Metadata } from "next";
import { DatasetDoctor } from "@/features/dataset/dataset-doctor";
export const metadata: Metadata = {
  title: "Dataset Doctor",
  description:
    "Inspect CSV data locally: missing values, duplicates, column profiles, distributions, and explainable research questions.",
};
export default function DatasetDoctorPage() {
  return <DatasetDoctor />;
}
