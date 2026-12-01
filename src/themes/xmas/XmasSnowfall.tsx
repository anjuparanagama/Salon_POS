import type { CSSProperties } from "react";
import "./xmas.css";

const XMAS_ICONS = [
  "/themes/xmas/gift-box.png",
  "/themes/xmas/santa-hat.png",
  "/themes/xmas/snowman.png",
] as const;

interface SnowflakeSpec {
  id: number;
  left: string;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
  blur: number;
  twinkle: number;
  iconSrc?: string;
}

// Deterministic pseudo-random generator so flake layout is stable across renders
function seeded(index: number, salt: number): number {
  const x = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function createSnowflakes(count: number): SnowflakeSpec[] {
  let iconCounter = 0;

  return Array.from({ length: count }, (_, i) => {
    const r1 = seeded(i, 1);
    const r2 = seeded(i, 2);
    const r3 = seeded(i, 3);
    const r4 = seeded(i, 4);
    const r5 = seeded(i, 5);

    const isIcon = i % 5 === 0;
    const iconSrc = isIcon
      ? XMAS_ICONS[iconCounter++ % XMAS_ICONS.length]
      : undefined;

    return {
      id: i,
      left: `${(r1 * 92 + 3).toFixed(2)}%`,
      size: isIcon ? Math.round(15 + r2 * 7) : Math.round(3 + r2 * 5),
      duration: Number((8 + r3 * 8.5).toFixed(2)),
      delay: Number((-r4 * 14).toFixed(2)),
      drift: Math.round((r5 - 0.5) * 32),
      opacity: isIcon
        ? Number((0.65 + r2 * 0.3).toFixed(2))
        : Number((0.35 + r2 * 0.5).toFixed(2)),
      blur: !isIcon && r3 > 0.72 ? 1 : 0,
      twinkle: Number((3.5 + r4 * 3.5).toFixed(2)),
      iconSrc,
    };
  });
}

const DEFAULT_FLAKES = createSnowflakes(34);
const DENSE_FLAKES = createSnowflakes(52);

export type XmasSnowfallProps = {
  /** Number density preset: "sidebar" (default) or "shell" */
  density?: "sidebar" | "shell";
  /** Optional extra classes (e.g. z-index overrides) */
  className?: string;
};

/**
 * Seasonal Christmas snowfall overlay for background layers.
 * Strictly pointer-events-none and GPU-composited.
 */
export function XmasSnowfall({
  density = "sidebar",
  className = "",
}: XmasSnowfallProps) {
  const flakes = density === "shell" ? DENSE_FLAKES : DEFAULT_FLAKES;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`.trim()}
    >
      {flakes.map((flake) => {
        const style = {
          left: flake.left,
          width: `${flake.size}px`,
          height: `${flake.size}px`,
          filter: flake.blur ? `blur(${flake.blur}px)` : undefined,
          "--snow-duration": `${flake.duration}s`,
          "--snow-delay": `${flake.delay}s`,
          "--snow-drift": `${flake.drift}px`,
          "--snow-opacity": flake.opacity,
          "--snow-twinkle": `${flake.twinkle}s`,
        } as CSSProperties;

        if (flake.iconSrc) {
          return (
            <img
              key={flake.id}
              src={flake.iconSrc}
              alt=""
              draggable={false}
              className="xmas-snowflake xmas-snowflake--icon"
              style={style}
            />
          );
        }

        return (
          <span
            key={flake.id}
            className="xmas-snowflake"
            style={style}
          />
        );
      })}
    </div>
  );
}

export default XmasSnowfall;
