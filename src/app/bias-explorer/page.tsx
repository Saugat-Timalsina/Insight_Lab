import type { Metadata } from "next";
import { BiasExplorer } from "@/features/bias/bias-explorer";
export const metadata: Metadata = { title: "Bias Explorer" };
export default function Page() {
  return <BiasExplorer />;
}
