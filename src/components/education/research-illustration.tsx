export function ResearchIllustration() {
  const points = [
    [65, 184],
    [87, 160],
    [112, 176],
    [132, 139],
    [151, 151],
    [177, 113],
    [198, 135],
    [223, 89],
    [244, 111],
    [269, 66],
    [296, 85],
    [317, 45],
  ];
  return (
    <figure className="research-figure">
      <figcaption>
        <span className="figure-dot" />A closer look<span className="mono">FIG. 01</span>
      </figcaption>
      <div className="figure-body">
        <div className="figure-label">ONE PATTERN. MORE QUESTIONS.</div>
        <svg
          viewBox="0 0 380 252"
          role="img"
          aria-labelledby="research-graphic-title research-graphic-desc"
        >
          <title id="research-graphic-title">
            A pattern invites further investigation
          </title>
          <desc id="research-graphic-desc">
            Concept illustration with two groups of invented points. An upward pattern is
            an invitation to ask about context, not evidence of causation.
          </desc>
          <defs>
            <pattern id="plot-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M40 0H0V40" fill="none" stroke="#DCE5E6" strokeWidth="0.7" />
            </pattern>
          </defs>
          <rect x="40" y="20" width="300" height="190" fill="url(#plot-grid)" />
          <path d="M40 20v190h300" stroke="#64748B" fill="none" />
          <path
            d="m60 186 265-132"
            stroke="#0F766E"
            strokeWidth="1.5"
            strokeDasharray="5 5"
          />
          {points.map(([x, y], i) => (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={i === 6 ? 7 : 5}
              fill={i % 3 === 0 ? "#0B1F33" : "#0F766E"}
              stroke="white"
              strokeWidth="2"
            />
          ))}
          <circle cx="198" cy="135" r="18" fill="none" stroke="#0F766E" strokeWidth="1" />
          <path d="M216 135h48" stroke="#0F766E" />
          <text x="45" y="239" fill="#475569" fontSize="11">
            CONTEXT →
          </text>
          <text
            x="350"
            y="202"
            fill="#475569"
            fontSize="11"
            transform="rotate(-90 350 202)"
          >
            OBSERVATION →
          </text>
        </svg>
        <div className="figure-question">
          <span aria-hidden="true">↳</span>
          <p>
            A relationship is a starting point.
            <br />
            <strong>What else could explain it?</strong>
          </p>
        </div>
      </div>
      <div className="figure-footer">
        <span className="mono">CONCEPT ILLUSTRATION</span>
        <span>Invented points · not an analysis</span>
      </div>
    </figure>
  );
}
