# Implemented architecture diagrams

These eight Mermaid diagrams describe the current implementation. No database, AI service, upload backend or future persistence is implied. [Source architecture](../ARCHITECTURE.md) and module contracts provide details.

## 1. Overall system

```mermaid
flowchart LR
  host[Next shell and static assets] --> browser[Browser React interface]
  browser --> dataset[DatasetProvider]
  dataset --> evidence[EvidenceProvider]
  evidence --> readiness[ReadinessProvider]
  dataset <--> dw[Dataset worker: source and derived cache]
  browser <--> sw[Statistics worker]
  browser <--> bw[Independent simulation worker]
  readiness --> files[Explicit local report downloads]
```

Source: `src/app/layout.tsx`, `src/features/*/session-provider.tsx`.

## 2. Browser-worker processing

```mermaid
sequenceDiagram
  participant UI as Browser upload
  participant P as Dataset provider
  participant W as New dataset worker
  UI->>P: File plus local identity
  P->>W: Load job
  W->>W: Validate / parse / profile
  W-->>P: Progress / ready or safe error
  alt New load fully accepted
    P->>P: Atomically replace accepted worker/profile
  else Error or cancel
    P->>W: Terminate new worker
    P->>P: Retain prior accepted source
  end
```

Source: `features/dataset/session-provider.tsx`, `workers/dataset.worker.ts`.

## 3. Shared dataset lifecycle

```mermaid
stateDiagram-v2
  [*] --> Empty
  Empty --> Loading: select file / synthetic example
  Loading --> Accepted: validated ready
  Loading --> Empty: reject / cancel without prior source
  Accepted --> ReplacementPending: select replacement
  ReplacementPending --> Accepted: cancel / reject keeps old source
  ReplacementPending --> Accepted: ready accepts new identity, old outputs stale
  Accepted --> Empty: confirmed clear / reload / close
  Accepted --> Accepted: client navigation, queries, charts, analysis
```

Refresh/close creates a new page session; no restoration from persistent storage exists.

## 4. Statistical computation

```mermaid
flowchart LR
  source[Accepted worker-owned table] --> extract[Validated selected input / pair-ID check]
  extract --> worker[Statistics worker: analyze]
  config[Applied config and design assertions] --> extract
  worker --> pure[Pure statistics / distributions / typed unavailable states]
  pure --> result[Summary result plus paged derived tables]
  result --> ui[UI currentness / numerical alternatives]
  result --> export[Explicit local CSV / JSON]
  ui --> registry[Immutable Evidence projection]
```

Source: `lib/analysis/{input,engine,statistics,distributions,export}.ts`, `features/statistics/use-analysis.ts`.

## 5. Evidence rule engine

```mermaid
flowchart LR
  revisions[Bound analysis/chart revisions and profile] --> input[Validated evaluation input]
  assertions[Structured learner claim/design/source] --> input
  input --> currency[Identity / availability / stale checks]
  currency --> rules[30 pure versioned rules]
  rules --> findings[Scoped findings with references / limitations]
  findings --> snapshot[Applied evaluation identity and exact input key]
  snapshot --> display[Review / local report]
```

No free-text semantic understanding, credibility score or scientific approval branch exists. Source: `lib/evidence` and `features/evidence`.

## 6. Readiness traceability

```mermaid
flowchart TD
  context[Exact question and dataset binding] --> scope[Criterion dependency scope]
  outputs[Explicit selected revisions and applied evaluation] --> scope
  notes[Project / contextual journal / presentation responses] --> scope
  scope --> assess[24 criteria across eight dimensions]
  previous[Saved learner review and original scope] --> assess
  assess --> status[Available / information / concern / NA / reviewed / stale]
  status --> actions[Dependency-ordered actions]
  status --> report[Summary report and manifest]
```

A learner review cannot remove actual findings; a manifest is not a source-content hash. Source: `lib/readiness/{catalog,engine,report}.ts`.

## 7. Privacy boundary

```mermaid
flowchart LR
  network[Network: site assets and host request metadata] --> page[Public shell in browser]
  subgraph Local_browser_memory
    page --> input[Local File]
    input --> raw[Worker-owned records]
    raw --> summaries[Bounded views and computed summaries]
    learner[Learner text] --> review[Evidence / Readiness state]
    summaries --> review
  end
  summaries --> download[User-selected local downloads]
  review --> download
```

There is no implemented arrow carrying rows/headers/filenames/learner text to the network. Downloads may be sensitive; host logs, extensions and device storage are separate concerns.

## 8. Student research workflow

```mermaid
flowchart LR
  question[Learner question] --> doctor[Dataset Doctor]
  doctor --> studio[Visualization Studio]
  studio --> statistics[Statistics Lab]
  statistics --> checker[Evidence Checker]
  checker --> readiness[Research Readiness]
  readiness --> revise[Learner investigates / revises]
  revise --> question
  readiness --> report[Local report / manifest]
  bias[Bias Explorer: separate synthetic assumptions] -. conceptual learning .-> revise
```

Bias outputs and the isolated readiness demo never silently replace the accepted research dataset.
