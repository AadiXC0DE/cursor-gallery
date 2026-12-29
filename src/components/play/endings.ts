import type { Actor } from "@/components/site/scene";
import type { Game } from "@/content/games";

export interface Ending {
  /** Shown in place of a score when the game was lost. */
  title?: string;
  /** What we think of it. */
  line: string;
  /** What you send to a friend, before the link. {score} is filled in. */
  share: string;
  actors: Actor[];
}

/** Fills a block with the same few drawings, without a pattern to spot. */
const many = (
  arts: string[],
  count: number,
  size: number,
  rest: Partial<Actor> = {}
): Actor[] =>
  Array.from({ length: count }, (_, i) => ({
    art: arts[i % arts.length],
    x: 6 + ((i * 61.8) % 90),
    y: 8 + ((i + 0.5) / count) * 100 * 0.92,
    size: size * (0.8 + ((i * 7) % 5) / 10),
    turn: ((i * 47) % 50) - 25,
    does: "flee",
    ...rest,
  }));

/** Worst to best is up to each game. The first one that fits is used. */
export function endingFor(
  id: Game["id"],
  score: number,
  lost: boolean
): Ending {
  switch (id) {
    case "you": {
      const crowd = many(["gallery~arrow"], 16, 13, { does: "lie", lag: 0.8 });
      crowd.forEach((arrow, i) => (arrow.by = (i % 6) + 1));
      if (lost)
        return {
          title: "Replaced",
          line: "Another arrow took the flag, and your job. It starts on Monday.",
          share: "I lost my own cursor in a crowd and got replaced by it.",
          actors: [
            ...crowd,
            { art: "gallery~arrow", x: 52, y: 60, size: 62, turn: 8 },
            { art: "crown", x: 38, y: 24, size: 34, turn: -16, does: "hop" },
          ],
        };
      const quick = score < 24_000;
      return {
        line: quick
          ? "You never doubted yourself. The others are a little hurt."
          : score < 50_000
            ? "You know yourself fairly well, for an arrow."
            : "You got there. The others had started making plans without you.",
        share: "I found myself among 57 arrows, eight times, in {score}.",
        actors: [
          ...crowd.slice(0, quick ? 16 : 11),
          {
            art: "gallery~arrow",
            x: 54,
            y: 58,
            size: 58,
            does: "hop",
            by: 0.3,
          },
          {
            art: quick ? "trumpet" : "party-hat",
            x: quick ? 80 : 36,
            y: 24,
            size: 34,
            does: "hop",
            by: 0.6,
          },
        ],
      };
    }

    case "herd":
      if (lost)
        return {
          title: "Too dark",
          line: "The sun went down first. The ducklings have a night life now.",
          share:
            "I am a sheepdog who was outrun by ducklings until it got dark.",
          actors: [
            { art: "moon", x: 74, y: 24, size: 46 },
            {
              art: "disco-ball",
              x: 26,
              y: 20,
              size: 34,
              does: "slide",
              by: 0.1,
            },
            ...many(["extras~duckling"], 9, 24, { does: "hop", by: 0.8 }).map(
              (duck, i) => ({ ...duck, y: 50 + ((i * 17) % 44) })
            ),
          ],
        };
      return {
        line:
          score < 60_000
            ? "Twenty-eight ducklings, all wet. You are a very good dog."
            : score < 110_000
              ? "All in. A good dog, if not a fast one."
              : "All in, eventually. Most of them went for a swim anyway.",
        share: "I herded 28 ducklings into a pond in {score}. Good dog.",
        actors: [
          ...many(["extras~duckling"], 12, 22),
          { art: "dog", x: 52, y: 54, size: 76, does: "hop", by: 0.2 },
        ],
      };

    case "steady":
      if (lost)
        return {
          title: "Worn out",
          line: "That was the last pencil. Someone has gone to the shop, slowly.",
          share: "I broke eight pencils trying to follow a line.",
          actors: [
            ...many(["extras~pencil-stub"], 9, 30),
            { art: "extras~pencil-stub", x: 52, y: 52, size: 74, turn: -12 },
          ],
        };
      return {
        line:
          score < 25_000
            ? "A surgeon would be nervous standing next to you."
            : score < 50_000
              ? "Steady enough to pour someone else’s tea."
              : "Slow, and inside the lines. Most people only manage one.",
        share:
          "I followed five shrinking lines to the end in {score}. No tea was served.",
        actors:
          score < 50_000
            ? [
                { art: "heron", x: 58, y: 54, size: 88, does: "hop", by: 0.1 },
                { art: "pencil", x: 18, y: 26, size: 38, does: "flee" },
                { art: "soldering-iron", x: 88, y: 20, size: 34, does: "flee" },
                {
                  art: "extras~pencil-stub",
                  x: 16,
                  y: 82,
                  size: 28,
                  does: "flee",
                },
              ]
            : [
                {
                  art: "snail",
                  x: 54,
                  y: 60,
                  size: 84,
                  does: "slide",
                  by: 0.05,
                },
                { art: "pencil", x: 24, y: 20, size: 36, does: "flee" },
                {
                  art: "extras~pencil-stub",
                  x: 82,
                  y: 22,
                  size: 32,
                  does: "flee",
                },
              ],
      };

    case "quick":
      if (lost)
        return {
          title: "Disarmed",
          line: "Ten darts in the wall. The pub has asked for them back.",
          share: "I missed so often in Quick that they took my darts away.",
          actors: [
            {
              art: "extras~target",
              x: 58,
              y: 48,
              size: 70,
              does: "flee",
              by: 1.2,
            },
            ...many(["dart"], 10, 24),
          ],
        };
      return {
        line:
          score < 480
            ? "That is suspiciously fast. Put the mouse down and show your hands."
            : score < 750
              ? "Quick. The targets would like a word."
              : score < 1100
                ? "Respectable. The targets had time to look up."
                : "Careful is also a style.",
        share: "I hit 24 shrinking targets at {score} each.",
        actors: [
          {
            art: "extras~target",
            x: 56,
            y: 52,
            size: 88,
            does: "follow",
            by: 0.03,
          },
          ...many([score < 750 ? "dart" : "foam-finger"], 6, 28, {
            does: "follow",
            by: 0.12,
          }),
          {
            art: score < 1100 ? "narwhal" : "snail",
            x: 76,
            y: 76,
            size: 46,
            does: "follow",
            by: 0.2,
            lag: 2,
          },
        ],
      };

    case "spill":
      if (score < 5)
        return {
          title: "Dry",
          line: "No coffee arrived. The carpet, on the other hand, is wide awake.",
          share: "I carried three coffees across an office and delivered none.",
          actors: [
            { art: "dog", x: 58, y: 58, size: 80, does: "hop", by: 0.3 },
            ...many(["coffee"], 5, 26),
          ],
        };
      return {
        line:
          score > 85
            ? "Barely a drop. You may carry the good cups now."
            : score > 55
              ? "Most of it got there. The rest is a stain with a story."
              : "They got a sip. The dog got the rest, and will not sleep.",
        share:
          "I delivered {score} of the coffee. The dog knows where the rest is.",
        actors:
          score > 55
            ? [
                {
                  art: "coffee",
                  x: 56,
                  y: 56,
                  size: 84,
                  does: "slide",
                  by: 0.05,
                },
                {
                  art: "typewriter",
                  x: 20,
                  y: 24,
                  size: 40,
                  does: "hop",
                  by: 0.4,
                },
                { art: "donut", x: 86, y: 20, size: 34, does: "hop", by: 0.5 },
                { art: "stapler", x: 16, y: 82, size: 32, does: "flee" },
              ]
            : [
                { art: "dog", x: 60, y: 60, size: 82, does: "hop", by: 0.5 },
                {
                  art: "coffee",
                  x: 22,
                  y: 28,
                  size: 42,
                  turn: -96,
                  does: "flee",
                },
                { art: "alarm-clock", x: 84, y: 18, size: 34, does: "hop" },
                {
                  art: "coffee",
                  x: 14,
                  y: 80,
                  size: 30,
                  turn: 80,
                  does: "flee",
                },
              ],
      };

    case "hotspot":
      return {
        line:
          score < 1.5
            ? "You think like a cursor. We are not sure that is good."
            : score < 4
              ? "Close. You would only click the wrong thing now and then."
              : score < 8
                ? "Near enough to press the button next to it."
                : "Somewhere, a stranger’s file has just been deleted.",
        share: "I guessed where ten odd cursors click and was {score} off.",
        actors:
          score < 4
            ? [
                {
                  art: "quiet-target",
                  x: 50,
                  y: 50,
                  size: 76,
                  does: "follow",
                  by: 0.05,
                },
                {
                  art: "hand-ok",
                  x: 60,
                  y: 54,
                  size: 56,
                  does: "follow",
                  by: 0.12,
                },
                { art: "crown", x: 14, y: 26, size: 30, does: "hop" },
                { art: "gem", x: 90, y: 24, size: 28, does: "hop" },
              ]
            : [
                { art: "quiet-target", x: 22, y: 40, size: 46, does: "flee" },
                {
                  art: "foam-finger",
                  x: 62,
                  y: 54,
                  size: 74,
                  does: "follow",
                  by: 0.12,
                },
                { art: "magnifier", x: 90, y: 58, size: 40, does: "flee" },
              ],
      };

    case "laser":
      if (score >= 60_000)
        return {
          line: "A whole minute. The cat has asked for you by name.",
          share: "I was a laser dot for a full minute and the cat never won.",
          actors: [
            { art: "cat", x: 50, y: 58, size: 84, does: "follow", by: 0.05 },
            { art: "extras~yarn", x: 14, y: 82, size: 30, does: "flee" },
            { art: "extras~sofa", x: 86, y: 20, size: 40 },
            { art: "extras~laser-dot", x: 66, y: 26, size: 14, does: "chase" },
          ],
        };
      return {
        line:
          score > 30_000
            ? "The cat had a lovely time. You were the time."
            : "Over quickly. The cat has gone back to looking at the wall.",
        share: "I kept a cat busy with a laser for {score}.",
        actors: [
          { art: "cat", x: 48, y: 44, size: 78, does: "follow", by: 0.04 },
          { art: "extras~vase-broken", x: 84, y: 78, size: 40 },
          {
            art: "extras~paw",
            x: 24,
            y: 86,
            size: 46,
            turn: 12,
            does: "follow",
            by: 0.2,
          },
          {
            art: "extras~paw",
            x: 58,
            y: 90,
            size: 46,
            turn: -8,
            does: "follow",
            by: 0.2,
          },
          {
            art: "extras~laser-dot",
            x: 42,
            y: 74,
            size: 12,
            does: "follow",
            by: 0.3,
          },
        ],
      };
  }
}
