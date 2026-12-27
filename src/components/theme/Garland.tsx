import type { CSSProperties } from "react";

const BULB_COUNT = 17;

const TONES = ["warm", "red", "cream"] as const;

const BULBS = Array.from({ length: BULB_COUNT }, (_, index) => ({
  id: index,
  left: 3 + (index * 94) / (BULB_COUNT - 1),
  delay: -((index * 0.43) % 2.8),
  duration: 2.6 + (index % 4) * 0.35,
  tone: TONES[index % TONES.length],
}));

/**
 * Декоративная гирлянда для новогодней темы.
 * Показывается только при data-theme="new-year"; при reduced-motion лампочки статичны.
 */
export function Garland() {
  return (
    <div aria-hidden="true" className="garland">
      {BULBS.map((bulb) => {
        const style = {
          left: `${bulb.left}%`,
          animationDelay: `${bulb.delay}s`,
          animationDuration: `${bulb.duration}s`,
        } as CSSProperties;

        return (
          <span
            key={bulb.id}
            className="garland-bulb"
            data-tone={bulb.tone}
            style={style}
          />
        );
      })}
    </div>
  );
}
