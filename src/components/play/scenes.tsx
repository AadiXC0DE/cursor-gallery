"use client";

import type { ReactNode } from "react";
import { onWave, Scene, type Actor } from "@/components/site/scene";
import type { Game } from "@/content/games";

/** What a game looks like when nobody is playing it. */
const SCENES: Record<Game["id"], { actors: Actor[]; scenery?: ReactNode }> = {
  you: {
    actors: [
      [12, 20, 1],
      [30, 62, 2],
      [47, 24, 3],
      [66, 70, 4],
      [84, 26, 5],
      [92, 74, 6],
      [8, 80, 3],
      [24, 34, 5],
      [39, 88, 1],
      [58, 46, 2],
      [73, 14, 4],
      [80, 52, 1],
      [18, 58, 6],
      [52, 72, 5],
      [50, 50, 0],
    ].map(([x, y, by]) => ({
      art: "gallery~arrow",
      x,
      y,
      by,
      size: 13,
      does: "lie",
      lag: 0.6,
    })),
    scenery: (
      <svg
        viewBox="0 0 40 40"
        className="absolute left-[60%] top-[8%] w-[max(4rem,11cqw)]"
      >
        <path
          d="M12 38 V5"
          stroke="#111"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M13.5 6 L35 13 L13.5 21 Z"
          fill="#ff5436"
          stroke="#111"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },

  herd: {
    actors: [
      ...(
        [
          [10, 24, 17],
          [22, 60, 15],
          [31, 20, 14],
          [40, 78, 18],
          [47, 40, 15],
          [14, 88, 16],
          [57, 14, 15],
          [55, 86, 14],
          [30, 44, 13],
        ] as const
      ).map(
        ([x, y, size]): Actor => ({
          art: "extras~duckling",
          x,
          y,
          size,
          does: "flee",
          by: 1.1,
        })
      ),
      { art: "extras~duckling", x: 77, y: 42, size: 15, does: "hop", by: 0.3 },
      { art: "extras~duckling", x: 88, y: 64, size: 14, does: "hop", by: 0.3 },
      { art: "dog", x: 22, y: 36, size: 27, does: "chase", lag: 2.6 },
    ],
    scenery: (
      <svg
        viewBox="0 0 200 200"
        className="absolute -right-[6%] top-[4%] h-full w-[42%] overflow-visible"
        preserveAspectRatio="none"
      >
        <path
          d="M100 6 C150 2 196 40 194 96 C193 152 150 196 98 194 C44 193 4 154 6 98 C8 44 48 9 100 6 Z"
          fill="#9bd6ff"
          stroke="#0f4a2b"
          strokeWidth="6"
        />
        <path
          d="M40 78 h34 M60 132 h30 M112 34 h34 M120 168 h30"
          stroke="#fff"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },

  steady: {
    actors: [
      {
        art: "pencil",
        x: 24,
        y: 44,
        size: 27,
        does: "ride",
        by: 13,
        to: [23, 1.5, 0],
      },
      {
        art: "soldering-iron",
        x: 56,
        y: 72,
        size: 25,
        does: "ride",
        by: 11,
        to: [54, 2, 2],
        lag: 2,
      },
      {
        art: "heron",
        x: 80,
        y: 90,
        size: 23,
        does: "ride",
        by: 9,
        to: [83, 2.5, 4],
        lag: 3.2,
      },
    ],
    scenery: (
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible"
      >
        {(
          [
            [[23, 1.5, 0], 13, 46],
            [[54, 2, 2], 11, 28],
            [[83, 2.5, 4], 9, 14],
          ] as [[number, number, number], number, number][]
        ).map(([wave, height, width]) => (
          <polyline
            key={width}
            points={Array.from(
              { length: 61 },
              (_, i) =>
                `${i * 2 - 10},${onWave(i * 2 - 10, wave, height).toFixed(2)}`
            ).join(" ")}
            fill="none"
            stroke="#9bd6ff"
            strokeWidth={width}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
    ),
  },

  quick: {
    actors: [
      {
        art: "extras~target",
        x: 80,
        y: 46,
        size: 72,
        does: "follow",
        by: -0.05,
      },
      {
        art: "extras~target",
        x: 40,
        y: 26,
        size: 34,
        does: "follow",
        by: -0.1,
      },
      {
        art: "extras~target",
        x: 13,
        y: 62,
        size: 25,
        does: "follow",
        by: -0.14,
      },
      {
        art: "extras~target",
        x: 46,
        y: 84,
        size: 17,
        does: "follow",
        by: -0.18,
      },
      {
        art: "extras~target",
        x: 12,
        y: 14,
        size: 11,
        does: "follow",
        by: -0.22,
      },
      {
        art: "narwhal",
        x: 62,
        y: 80,
        size: 24,
        does: "follow",
        by: 0.55,
        lag: 2.6,
      },
      {
        art: "foam-finger",
        x: 26,
        y: 46,
        size: 24,
        does: "follow",
        by: 0.7,
        lag: 1.7,
      },
      { art: "dart", x: 56, y: 44, size: 26, does: "follow", by: 0.9 },
    ],
  },

  spill: {
    actors: [
      { art: "typewriter", x: 84, y: 42, size: 38, does: "hop", by: 0.3 },
      {
        art: "dog",
        x: 55,
        y: 60,
        size: 30,
        does: "slide",
        by: -0.25,
        lag: 2.4,
      },
      { art: "cactus", x: 66, y: 24, size: 24, does: "hop", by: 0.5 },
      { art: "coffee", x: 24, y: 40, size: 42, does: "chase", lag: 2 },
    ],
    scenery: (
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible"
      >
        <path d="M58 60 H110 V72 H58 Z M66 72 H70 V104 H66 Z" fill="#7a3b1d" />
        <g fill="#6b3216">
          <ellipse cx="14" cy="82" rx="7" ry="6" />
          <ellipse cx="25" cy="89" rx="2.4" ry="3" />
          <ellipse cx="38" cy="84" rx="4" ry="4" />
          <ellipse cx="7" cy="92" rx="1.8" ry="2.4" />
          <ellipse cx="46" cy="93" rx="1.6" ry="2" />
        </g>
      </svg>
    ),
  },

  hotspot: {
    actors: [
      { art: "scissors", x: 15, y: 46, size: 54, does: "follow", by: 0.05 },
      { art: "hand-ok", x: 44, y: 56, size: 58, does: "follow", by: 0.09 },
      { art: "witch-hat", x: 74, y: 38, size: 50, does: "follow", by: 0.05 },
      { art: "magnifier", x: 95, y: 78, size: 46, does: "follow", by: 0.09 },
      {
        art: "quiet-target",
        x: 32,
        y: 24,
        size: 24,
        does: "follow",
        by: 1,
        lag: 0.7,
      },
    ],
  },

  laser: {
    actors: [
      {
        art: "extras~paw",
        x: 49,
        y: 88,
        size: 34,
        turn: 20,
        does: "follow",
        by: 0.3,
        lag: 1.6,
      },
      {
        art: "extras~paw",
        x: 90,
        y: 90,
        size: 34,
        turn: -20,
        does: "follow",
        by: 0.3,
        lag: 1.9,
      },
      {
        art: "extras~paw",
        x: 68,
        y: 94,
        size: 30,
        turn: -6,
        does: "follow",
        by: 0.22,
        lag: 2.4,
      },
      { art: "cactus", x: 80, y: 34, size: 32, does: "hop", by: 0.3 },
      { art: "lava-lamp", x: 93, y: 32, size: 36, does: "hop", by: 0.3 },
      { art: "cat", x: 34, y: 54, size: 56, does: "follow", by: 0.6, lag: 3.4 },
      {
        art: "extras~laser-dot",
        x: 62,
        y: 40,
        size: 11,
        does: "follow",
        by: 1,
        lag: 0.7,
      },
    ],
  },
};

export function GameScene({
  id,
  className,
}: {
  id: Game["id"];
  className?: string;
}) {
  const { actors, scenery } = SCENES[id];
  return (
    <Scene auto actors={actors} className={className}>
      {scenery}
    </Scene>
  );
}
