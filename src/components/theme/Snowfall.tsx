import type { CSSProperties } from "react";

const FLAKES = Array.from({ length: 20 }, (_, index) => ({
  id: index,
  left: (index * 37 + 5) % 100,
  size: 3 + (index % 4) * 1.25,
  duration: 11 + (index % 6) * 2.2,
  delay: -((index * 2.3) % 22),
  drift: -28 + (index % 9) * 7,
  opacity: 0.45 + (index % 3) * 0.15,
}));

/**
 * Лёгкий CSS-снегопад для новогодней темы.
 * Скрыт вне data-theme="new-year" и полностью отключается при
 * prefers-reduced-motion: reduce (см. globals.css).
 */
export function Snowfall() {
  return (
    <div aria-hidden="true" className="snowfall">
      {FLAKES.map((flake) => {
        const style = {
          left: `${flake.left}%`,
          width: `${flake.size}px`,
          height: `${flake.size}px`,
          animationDelay: `${flake.delay}s`,
          animationDuration: `${flake.duration}s`,
          "--snow-opacity": flake.opacity,
          "--snow-drift": `${flake.drift}px`,
        } as CSSProperties;

        return <span key={flake.id} className="snowflake" style={style} />;
      })}
    </div>
  );
}
