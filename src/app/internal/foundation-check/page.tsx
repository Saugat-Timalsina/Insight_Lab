import { notFound } from "next/navigation";
import { CheckPanel } from "@/features/foundation-check/check-panel";
import { PageIntro } from "@/components/ui/primitives";
export default function FoundationCheck() {
  if (process.env.INSIGHTLAB_ENABLE_CHECKS !== "1") notFound();
  return (
    <div className="shell reading-page">
      <PageIntro eyebrow="INTERNAL TECHNICAL CHECK" title="Foundation integration">
        <p>
          Test build only. Uses a fixed synthetic fixture with no uploads or persistence.
        </p>
      </PageIntro>
      <CheckPanel />
    </div>
  );
}
