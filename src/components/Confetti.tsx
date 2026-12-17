/** A one-off burst of paper confetti in the poster colours. Pure CSS, positions fixed so server and client match. */
const COLORS = ["var(--coral)", "var(--band)", "var(--navy)", "var(--s0-bg)", "var(--coral-soft)"];
const PIECES = Array.from({ length: 28 }, (_, k) => {
  const r = (n: number) => ((k * 9301 + n * 49297) % 233280) / 233280; // deterministic "random"
  return {
    left: Math.round(r(1) * 100),
    dx: Math.round((r(2) - 0.5) * 120),
    rot: Math.round(360 + r(3) * 540),
    dur: (1.6 + r(4) * 1.2).toFixed(2),
    delay: (r(5) * 0.35).toFixed(2),
    w: 6 + Math.round(r(6) * 6),
    round: k % 4 === 0,
    color: COLORS[k % COLORS.length],
  };
});

export function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {PIECES.map((p, k) => (
        <span
          key={k}
          className={`confetti absolute top-0 border border-navy/30 ${p.round ? "rounded-full" : "rounded-[2px]"}`}
          style={
            {
              left: `${p.left}%`,
              width: p.w,
              height: p.round ? p.w : p.w * 1.6,
              background: p.color,
              "--dx": `${p.dx}px`,
              "--rot": `${p.rot}deg`,
              "--dur": `${p.dur}s`,
              "--delay": `${p.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
