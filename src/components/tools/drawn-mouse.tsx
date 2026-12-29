/** Button numbers as the browser reports them. */
export const BUTTONS = [
  { id: 0, name: "Left" },
  { id: 1, name: "Wheel" },
  { id: 2, name: "Right" },
  { id: 3, name: "Back" },
  { id: 4, name: "Forward" },
] as const;

const INK = "#111";
const REST = "#fff";
const SEEN = "#8be3b4";
const HELD = "#ff5436";

/** A mouse from above. Whatever is held lights up, whatever worked stays green. */
export function DrawnMouse({
  held,
  seen = [],
  turn = 0,
  className,
}: {
  held: readonly number[];
  seen?: readonly number[];
  /** How far the wheel has rolled, in any unit. */
  turn?: number;
  className?: string;
}) {
  const fill = (id: number) =>
    held.includes(id) ? HELD : seen.includes(id) ? SEEN : REST;
  const push = (id: number, x: number, y: number) =>
    held.includes(id) ? `translate(${x} ${y})` : undefined;
  const roll = ((turn % 24) + 24) % 24;
  return (
    <svg
      viewBox="-24 -70 348 540"
      className={className}
      aria-hidden="true"
      stroke={INK}
      strokeWidth="9"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path
        d="M150 14C150-20 190-14 186-44S150-60 152-90"
        fill="none"
        strokeWidth="15"
      />
      {/* Side buttons stick out from behind the body. */}
      <path
        d="M22 176h-22q-12 0-12 12v42q0 10 12 10h22z"
        fill={fill(4)}
        transform={push(4, 8, 0)}
      />
      <path
        d="M22 246h-22q-12 0-12 12v42q0 10 12 10h22z"
        fill={fill(3)}
        transform={push(3, 8, 0)}
      />
      <path
        d="M150 14C62 14 18 70 18 160v140c0 88 52 150 132 150s132-62 132-150V160C282 70 238 14 150 14z"
        fill="#ffb81f"
      />
      <path
        d="M150 14C62 14 18 70 18 160v38q66 20 132 20z"
        fill={fill(0)}
        transform={push(0, 0, 7)}
      />
      <path
        d="M150 14c88 0 132 56 132 146v38q-66 20-132 20z"
        fill={fill(2)}
        transform={push(2, 0, 7)}
      />
      <g transform={push(1, 0, 6)}>
        <rect x="128" y="70" width="44" height="96" fill={fill(1)} />
        <svg x="132" y="74" width="36" height="88" viewBox="0 0 36 88">
          {[-1, 0, 1, 2, 3].map((n) => (
            <path
              key={n}
              d={`M6 ${n * 24 + roll + 8}h24`}
              strokeWidth="7"
              fill="none"
            />
          ))}
        </svg>
      </g>
      {/* A small arrow, in case anyone wonders what it is for. */}
      <path
        d="M122 290v82l20-18 14 32 18-8-14-31h27z"
        fill="#fff"
        strokeWidth="8"
      />
    </svg>
  );
}
