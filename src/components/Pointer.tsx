/**
 * A tapping hand that shows exactly where to press next, with an optional speech bubble
 * ("यहाँ दबाइए"). Place it inside a `relative` parent and position it with className;
 * the fingertip is at the top centre of the hand. It never catches taps itself.
 * With reduced motion it stays still.
 */
export function Pointer({ className = "", say, side = "below", flip = false }: { className?: string; say?: string; side?: "below" | "above"; flip?: boolean }) {
  return (
    <span aria-hidden className={`pointer-events-none absolute z-20 flex flex-col items-center ${className}`}>
      {say && side === "above" && <Bubble text={say} tail="down" />}
      <span className={`relative ${side === "above" ? "rotate-180" : ""}`}>
        {/* the tap ripple at the fingertip */}
        <span className="tap-ring absolute top-[-6px] left-1/2 h-7 w-7 -translate-x-1/2 rounded-full border-[3px] border-coral" />
        <span className={`point-tap block ${flip ? "-scale-x-100" : ""}`}>
          <Hand />
        </span>
      </span>
      {say && side === "below" && <Bubble text={say} tail="up" />}
    </span>
  );
}

function Bubble({ text, tail }: { text: string; tail: "up" | "down" }) {
  return (
    <span className={`pop-in relative whitespace-nowrap rounded-full bg-slate px-3 py-1.5 text-[0.95rem] font-bold text-beige shadow-stamp ${tail === "up" ? "mt-1" : "mb-1"}`}>
      {text}
      <span className={`absolute left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-slate ${tail === "up" ? "-top-1" : "-bottom-1"}`} />
    </span>
  );
}

/** a pointing hand: all shapes drawn once with a thick outline, then again filled on top, for one clean silhouette */
function Hand() {
  const shapes = (
    <>
      <rect x="14" y="2" width="10" height="28" rx="5" />
      <rect x="23" y="17" width="8" height="16" rx="4" />
      <rect x="30" y="19" width="7.5" height="15" rx="3.75" />
      <rect x="4" y="25" width="16" height="8" rx="4" transform="rotate(35 12 29)" />
      <rect x="11" y="22" width="26.5" height="24" rx="9" />
    </>
  );
  return (
    <svg width="44" height="52" viewBox="0 0 42 50" className="drop-shadow-[2px_3px_0_rgb(47_62_76/0.25)]">
      <g fill="#2F3E4C" stroke="#2F3E4C" strokeWidth="5" strokeLinejoin="round">
        {shapes}
      </g>
      <g fill="#FFF8EE">{shapes}</g>
      <path d="M24.5 22v8M31 24v7" stroke="#2F3E4C" strokeOpacity="0.25" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
