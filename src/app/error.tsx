"use client";
import { PageIntro } from "@/components/ui/primitives";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="shell reading-page">
      <PageIntro eyebrow="SOMETHING WENT WRONG" title="Let’s try that again.">
        <p>This page couldn’t load. You can retry or return home using the navigation.</p>
      </PageIntro>
      <button className="button button-primary" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
