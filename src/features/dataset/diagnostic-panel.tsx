import type { Diagnostic } from "@/types/dataset";
export function DiagnosticPanel({
  items,
  title,
}: {
  items: Diagnostic[];
  title: string;
}) {
  return (
    <section className="diagnostic-panel">
      <h3>{title}</h3>
      {!items.length ? (
        <p className="small-copy">
          No rules flagged this view. This does not certify data quality or research
          validity.
        </p>
      ) : (
        items.map((item) => (
          <details className="diagnostic" key={item.id}>
            <summary>{item.title}</summary>
            <dl>
              <dt>Observed</dt>
              <dd>{item.observed}</dd>
              <dt>Why it might matter</dt>
              <dd>{item.why}</dd>
              <dt>Investigate</dt>
              <dd>{item.investigate}</dd>
              <dt>Limits of this rule</dt>
              <dd>{item.limitation}</dd>
            </dl>
          </details>
        ))
      )}
    </section>
  );
}
