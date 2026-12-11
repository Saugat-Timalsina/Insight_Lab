import { ActionLink, PageIntro } from "@/components/ui/primitives";
export default function NotFound() {
  return (
    <div className="shell reading-page">
      <PageIntro eyebrow="PAGE NOT FOUND" title="A different path, perhaps.">
        <p>
          This page isn’t part of the lab. Explore the module overview or return home.
        </p>
      </PageIntro>
      <ActionLink href="/">Back to InsightLab</ActionLink>
    </div>
  );
}
