import { SkillLogo } from "./SkillLogo";

function titleSeed(title: string): number {
  let value = 2166136261;
  for (const char of title) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

const random = (seed: number, index: number) => {
  const x = Math.sin(seed * 0.0001 + index * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

/** Seeded paper illustration for projects without an image or hand-drawn cover. */
export function AutoCover({
  title,
  stack,
  compact = false,
}: {
  title: string;
  stack: string[];
  compact?: boolean;
}) {
  const seed = titleSeed(title);
  const nodes = Array.from({ length: 9 }, (_, i) => ({
    x: 410 + random(seed, i * 2) * 340,
    y: 45 + random(seed, i * 2 + 1) * 300,
    r: 3 + random(seed, 40 + i) * 5,
  }));
  const waves = Array.from({ length: 4 }, (_, i) => {
    const y = 90 + i * 62 + random(seed, 70 + i) * 24;
    const bend = 45 + random(seed, 80 + i) * 55;
    return `M 350 ${y} C 450 ${y - bend}, 560 ${y + bend}, 790 ${y - 18}`;
  });

  return (
    <div
      className={`cover relative ${compact ? "aspect-video" : "aspect-[2/1]"} overflow-hidden rounded-md border border-border bg-background`}
      role="img"
      aria-label={`${title} cover`}
    >
      <svg aria-hidden viewBox="0 0 800 400" className="absolute inset-0 h-full w-full">
        <circle cx={660} cy={70} r={170} fill="var(--primary)" opacity={0.055} />
        <circle cx={420} cy={370} r={150} fill="var(--paper-deep)" opacity={0.55} />
        {Array.from({ length: 6 }, (_, i) => (
          <line
            key={`v${i}`}
            x1={390 + i * 76}
            y1={25}
            x2={390 + i * 76}
            y2={375}
            stroke="var(--border)"
            opacity={0.55}
          />
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <line
            key={`h${i}`}
            x1={350}
            y1={55 + i * 72}
            x2={790}
            y2={55 + i * 72}
            stroke="var(--border)"
            opacity={0.55}
          />
        ))}
        {seed % 2 === 0
          ? nodes.slice(1).map((node, i) => {
              const from = nodes[i]!;
              return (
                <line
                  key={`edge${i}`}
                  x1={from.x}
                  y1={from.y}
                  x2={node.x}
                  y2={node.y}
                  stroke="var(--primary)"
                  strokeWidth={1.2}
                  opacity={0.38}
                  className="c-move c-grow"
                />
              );
            })
          : waves.map((path, i) => (
              <path
                key={`wave${i}`}
                d={path}
                fill="none"
                stroke="var(--primary)"
                strokeWidth={1.4}
                opacity={0.22 + i * 0.07}
                className="c-move c-right"
              />
            ))}
        {nodes.map((node, i) => (
          <circle
            key={`node${i}`}
            cx={node.x}
            cy={node.y}
            r={node.r}
            fill={i % 4 === 0 ? "var(--primary)" : "var(--card)"}
            stroke="var(--primary)"
            strokeWidth={1.2}
            opacity={0.72}
            className="c-move c-grow"
          />
        ))}
        <path
          d="M 48 58 H 240 M 48 72 H 164"
          stroke="var(--foreground)"
          strokeWidth={1}
          opacity={0.16}
        />
      </svg>
      <p
        className={`font-display absolute ${compact ? "" : "bottom-7 left-7"} ${compact ? "bottom-5 left-5 text-xl" : "text-3xl"} max-w-[48%] leading-tight tracking-tight text-foreground`}
      >
        {title}
      </p>
      <div aria-hidden className="absolute inset-0">
        {stack.slice(0, 6).map((tool, i) => {
          const slots = [
            [58, 23],
            [76, 20],
            [89, 43],
            [82, 74],
            [64, 78],
            [53, 52],
          ];
          const [x, y] = slots[(i + seed) % slots.length]!;
          return (
            <span
              key={tool}
              className="group absolute grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-md border border-border bg-card shadow-paper"
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              <SkillLogo name={tool} className="h-5 w-5 text-[9px]" />
            </span>
          );
        })}
      </div>
    </div>
  );
}
