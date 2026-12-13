/** Hand-drawn inline SVG covers in the paper palette; one accent (primary). */
const ink = "var(--foreground)";
const soft = "var(--ink-soft)";
const acc = "var(--primary)";
const paper = "var(--paper-deep)";

function MarketPulse() {
  const pts = (r: number[]) =>
    r
      .map((v, i) => {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        return `${400 + Math.cos(a) * v},${200 + Math.sin(a) * v}`;
      })
      .join(" ");
  return (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i} className="c-move c-right">
          <rect
            x={50}
            y={70 + i * 90}
            width={120}
            height={66}
            rx={6}
            fill="var(--card)"
            stroke={soft}
          />
          <rect x={64} y={84 + i * 90} width={50} height={6} rx={3} fill={soft} />
          <rect x={64} y={98 + i * 90} width={86} height={4} rx={2} fill={paper} />
          <rect x={64} y={108 + i * 90} width={70} height={4} rx={2} fill={paper} />
          <path
            d={`M175 ${103 + i * 90} C 240 ${103 + i * 90}, 260 200, 300 200`}
            stroke={soft}
            fill="none"
            strokeDasharray="4 5"
          />
        </g>
      ))}
      <g className="c-move c-spin">
        {[40, 80, 120].map((r) => (
          <polygon key={r} points={pts([r, r, r, r, r, r])} fill="none" stroke={soft} />
        ))}
        <polygon
          points={pts([110, 70, 95, 50, 100, 80])}
          fill={acc}
          fillOpacity={0.12}
          stroke={ink}
        />
        <polygon
          points={pts([90, 105, 60, 100, 70, 110])}
          fill="none"
          stroke={acc}
          strokeWidth={2}
        />
      </g>
      <g className="c-move c-left">
        <rect x={570} y={110} width={180} height={180} rx={8} fill="var(--card)" stroke={soft} />
        <text x={588} y={140} fontSize={12} fill={acc} fontFamily="Inter" letterSpacing={2}>
          GAPS
        </text>
        {[0, 1, 2, 3].map((i) => (
          <rect
            key={i}
            x={588}
            y={158 + i * 28}
            width={140 - i * 22}
            height={10}
            rx={5}
            fill={i === 0 ? acc : paper}
          />
        ))}
      </g>
    </>
  );
}

function Upc() {
  const nodes = [
    [140, 100],
    [140, 300],
    [300, 200],
    [220, 200],
    [380, 90],
    [380, 310],
  ];
  return (
    <>
      <g className="c-move c-up">
        {nodes.map(([x, y], i) =>
          nodes
            .slice(i + 1, i + 3)
            .map(([x2, y2], j) => (
              <line key={`${i}-${j}`} x1={x} y1={y} x2={x2} y2={y2} stroke={soft} />
            )),
        )}
        {nodes.map(([x, y], i) => (
          <g key={i}>
            <circle
              cx={x}
              cy={y}
              r={i === 2 ? 22 : 14}
              fill={i === 2 ? acc : "var(--card)"}
              stroke={ink}
            />
          </g>
        ))}
        <path
          d="M322 200 C 420 200, 450 200, 520 200"
          stroke={acc}
          strokeWidth={2}
          fill="none"
          markerEnd=""
        />
      </g>
      <g className="c-move c-grow">
        <rect x={520} y={90} width={220} height={220} rx={10} fill="var(--card)" stroke={ink} />
        <rect x={540} y={110} width={180} height={90} rx={6} fill={paper} />
        <circle cx={630} cy={155} r={22} fill="none" stroke={acc} strokeWidth={2} />
        <rect x={540} y={218} width={110} height={10} rx={5} fill={ink} fillOpacity={0.7} />
        <rect x={540} y={238} width={150} height={6} rx={3} fill={soft} />
        <rect x={540} y={268} width={70} height={24} rx={12} fill={acc} />
      </g>
    </>
  );
}

function Reco() {
  const dots = Array.from({ length: 42 }).map((_, i) => {
    const c = i % 3;
    const a = i * 2.4,
      r = 20 + (i % 7) * 9;
    return {
      x: [140, 260, 200][c] + Math.cos(a) * r * 0.6,
      y: [140, 150, 270][c] + Math.sin(a) * r * 0.6,
      c,
    };
  });
  return (
    <>
      <g className="c-move c-left">
        {dots.map((d, i) => (
          <circle
            key={i}
            cx={d.x}
            cy={d.y}
            r={5}
            fill={d.c === 0 ? acc : d.c === 1 ? ink : soft}
            fillOpacity={d.c === 1 ? 0.6 : 0.9}
          />
        ))}
      </g>
      <path
        d="M330 200 C 400 200, 420 200, 480 200"
        stroke={soft}
        strokeDasharray="4 5"
        fill="none"
      />
      <g className="c-move c-right">
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} transform={`translate(490 ${80 + i * 52})`}>
            <rect
              width={250}
              height={40}
              rx={6}
              fill="var(--card)"
              stroke={i === 0 ? acc : soft}
              strokeWidth={i === 0 ? 2 : 1}
            />
            <text x={16} y={26} fontSize={14} fill={i === 0 ? acc : ink} fontFamily="Fraunces">
              {i + 1}
            </text>
            <rect
              x={44}
              y={16}
              width={170 - i * 26}
              height={8}
              rx={4}
              fill={i === 0 ? acc : paper}
            />
          </g>
        ))}
      </g>
    </>
  );
}

function Lstm() {
  const hist = "M40 270 C 90 240, 120 280, 170 230 S 250 220, 290 200 S 370 160, 420 180";
  return (
    <>
      {[100, 170, 240, 310].map((y) => (
        <line key={y} x1={40} x2={760} y1={y} y2={y} stroke={paper} />
      ))}
      <line x1={420} x2={420} y1={70} y2={330} stroke={soft} strokeDasharray="3 5" />
      <g className="c-move c-up">
        <path
          d="M420 180 C 480 150, 560 120, 620 130 S 720 90, 760 80 L 760 170 C 720 190, 640 200, 600 210 S 480 210, 420 180 Z"
          fill={acc}
          fillOpacity={0.14}
        />
        <path
          d="M420 180 C 480 165, 560 160, 620 165 S 720 130, 760 125"
          stroke={acc}
          strokeWidth={2.5}
          fill="none"
          strokeDasharray="7 6"
        />
      </g>
      <path d={hist} stroke={ink} strokeWidth={2.5} fill="none" />
      {[
        [170, 230],
        [290, 200],
        [420, 180],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={5} fill="var(--card)" stroke={ink} strokeWidth={2} />
      ))}
    </>
  );
}

function TextToRule() {
  return (
    <>
      <g className="c-move c-right">
        <text x={50} y={150} fontSize={22} fontFamily="Fraunces" fontStyle="italic" fill={ink}>
          “Give 10% off to users
        </text>
        <text x={50} y={182} fontSize={22} fontFamily="Fraunces" fontStyle="italic" fill={ink}>
          who recharge twice
        </text>
        <text x={50} y={214} fontSize={22} fontFamily="Fraunces" fontStyle="italic" fill={ink}>
          this month.”
        </text>
        <line x1={50} x2={170} y1={156} y2={156} stroke={acc} strokeWidth={2} />
        <line x1={50} x2={160} y1={220} y2={220} stroke={acc} strokeWidth={2} />
      </g>
      <path d="M330 190 L 420 190" stroke={soft} strokeDasharray="4 5" />
      <path d="M412 182 L 422 190 L 412 198" stroke={soft} fill="none" />
      <g className="c-move c-left" fontFamily="ui-monospace, monospace" fontSize={13}>
        <rect x={450} y={90} width={300} height={210} rx={8} fill="var(--card)" stroke={ink} />
        <rect x={450} y={90} width={300} height={30} rx={8} fill={paper} />
        <text x={468} y={110} fill={soft}>
          rule.json
        </text>
        <text x={468} y={150} fill={ink}>
          IF recharge.count
        </text>
        <text x={630} y={150} fill={acc}>
          ≥ 2
        </text>
        <text x={468} y={178} fill={ink}>
          AND period
        </text>
        <text x={630} y={178} fill={acc}>
          = month
        </text>
        <text x={468} y={206} fill={ink}>
          THEN discount
        </text>
        <text x={630} y={206} fill={acc}>
          10%
        </text>
        <rect x={468} y={240} width={90} height={26} rx={13} fill={acc} />
      </g>
    </>
  );
}

const covers: Record<string, () => React.ReactElement> = {
  "market-pulse": MarketPulse,
  upc: Upc,
  "reco-engine": Reco,
  "revenue-lstm": Lstm,
  "text-to-rule": TextToRule,
};

export function ProjectCover({ id, title }: { id: string; title: string }) {
  const C = covers[id];
  return (
    <div className="cover overflow-hidden rounded-md border border-border bg-background">
      <svg
        viewBox="0 0 800 400"
        role="img"
        aria-label={`${title} illustration`}
        className="block h-auto w-full"
      >
        <rect width={800} height={400} fill="var(--background)" />
        {C ? (
          <C />
        ) : (
          <text x={400} y={210} textAnchor="middle" fontSize={32} fill={soft} fontFamily="Fraunces">
            {title}
          </text>
        )}
      </svg>
    </div>
  );
}
