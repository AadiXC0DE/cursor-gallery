"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** What an actor does about the pointer. */
export type Does =
  /** Turns to point at it. */
  | "look"
  /** Gets out of its way. */
  | "flee"
  /** Drifts towards it, or away with a negative `by`. */
  | "follow"
  /** Goes and stands at `to` for as long as it is around. */
  | "gather"
  /** Jumps when it passes underneath. */
  | "hop"
  /** Moves sideways with it. */
  | "slide"
  /** Goes round the middle of the scene. */
  | "orbit"
  /** Runs after it, all the way. */
  | "chase"
  /** Rides along a wave under it. See `onWave`. */
  | "ride"
  /** Moves as the pointer does, but lies about the direction. */
  | "lie";

export interface Actor {
  /** A drawing: `penguin`, `arcade~arrow`, `extras~duckling`. */
  art: string;
  /** Middle of the drawing, in percent of the scene. */
  x: number;
  y: number;
  /** Percent of the scene's average side, so it holds up in any shape. */
  size: number;
  turn?: number;
  flip?: boolean;
  does?: Does;
  /** How much. What it means depends on `does`. */
  by?: number;
  /** For `gather`: where to stand, and how to turn. For `ride`: the wave. */
  to?: [x: number, y: number, turn?: number];
  /** For `look`: where the drawing points by itself, in degrees. */
  aim?: number;
  /** Higher is slower. 1 is normal. */
  lag?: number;
}

const LIES: ((x: number, y: number) => [number, number])[] = [
  (x, y) => [x, y],
  (x, y) => [-x, y],
  (x, y) => [x, -y],
  (x, y) => [-x, -y],
  (x, y) => [y, x],
  (x, y) => [-y, x],
  (x, y) => [y, -x],
];

/** Height of a wave at `x`, all in percent. `wave` is its middle, waves, start. */
export const onWave = (
  x: number,
  [middle, waves, start = 0]: [number, number, number?],
  height: number
) => middle + height * Math.sin((x / 100) * waves * Math.PI * 2 + start);

/** Most cursors point up and to the left. */
const AIM = -125;

const place = (x: number, y: number, turn: number, flip?: boolean) =>
  `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${turn.toFixed(1)}deg)${flip ? " scaleX(-1)" : ""}`;

interface Point {
  x: number;
  y: number;
}

/** Where an actor wants to be: an offset from its mark, and a turn. */
function wish(
  actor: Actor,
  pointer: Point | null,
  w: number,
  h: number
): [number, number, number] {
  const turn = actor.turn ?? 0;
  if (!pointer) return [0, 0, turn];
  const by = actor.by ?? 1;
  const unit = (w + h) / 2;
  const home = { x: (actor.x / 100) * w, y: (actor.y / 100) * h };
  const dx = pointer.x - home.x;
  const dy = pointer.y - home.y;
  const away = Math.hypot(dx, dy) || 1;
  switch (actor.does) {
    case "look": {
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      return [0, 0, angle - (actor.aim ?? AIM)];
    }
    case "flee": {
      const reach = unit * 0.5 * by;
      const push = Math.max(0, 1 - away / reach) * reach * 0.8;
      return [
        (-dx / away) * push,
        (-dy / away) * push,
        turn + (push / reach) * (dx > 0 ? -40 : 40),
      ];
    }
    case "follow":
      return [dx * by, dy * by, turn];
    case "gather": {
      const [x, y, to = 0] = actor.to ?? [actor.x, actor.y, turn];
      return [((x - actor.x) / 100) * w, ((y - actor.y) / 100) * h, to];
    }
    case "hop": {
      const near = Math.max(0, 1 - Math.abs(dx) / (unit * 0.3));
      return [0, -near * near * (3 - 2 * near) * unit * 0.2 * by, turn];
    }
    case "slide":
      return [(pointer.x - w / 2) * by, 0, turn];
    case "orbit": {
      const angle = (pointer.x / w - 0.5) * by * Math.PI;
      const x = home.x - w / 2;
      const y = home.y - h / 2;
      return [
        x * Math.cos(angle) - y * Math.sin(angle) - x,
        x * Math.sin(angle) + y * Math.cos(angle) - y,
        turn + (angle * 180) / Math.PI,
      ];
    }
    case "ride": {
      const x = Math.max(4, Math.min(94, (pointer.x / w) * 100));
      const y = onWave(x, actor.to ?? [actor.y, 1], by);
      // The tip goes on the line, and the tip is in the top left corner.
      const tip = (actor.size / 100) * unit * 0.44;
      return [(x / 100) * w + tip - home.x, (y / 100) * h + tip - home.y, turn];
    }
    case "chase":
      return [dx, dy, turn];
    case "lie": {
      const [x, y] = LIES[by % LIES.length](
        pointer.x - w / 2,
        pointer.y - h / 2
      );
      return [x * 0.8, y * 0.8, turn];
    }
    default:
      return [0, 0, turn];
  }
}

/**
 * Drawings that react to the pointer, composed inside whatever block they are
 * put in. It listens on its parent, so words on top of it don't get in the way.
 * It only runs while it is on screen and something still has to move, and
 * stands still for people who asked for less motion.
 */
export function Scene({
  actors,
  auto = false,
  live = false,
  className,
  children,
}: {
  actors: Actor[];
  /** Plays by itself until a real pointer turns up. */
  auto?: boolean;
  /** Use the moving drawings. Only for a few big ones. */
  live?: boolean;
  className?: string;
  /** Scenery, behind the actors. */
  children?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const cast = useRef<HTMLDivElement>(null);
  const script = useRef(actors);

  useEffect(() => {
    script.current = actors;
  }, [actors]);

  useEffect(() => {
    const scene = box.current!;
    const stage = scene.parentElement!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const touch = window.matchMedia("(hover: none)").matches;
    const wander = auto || touch;
    const elements = [...cast.current!.children] as HTMLElement[];
    const states = script.current.map(({ turn = 0 }) => ({
      x: 0,
      y: 0,
      turn,
      vx: 0,
      vy: 0,
      vt: 0,
    }));
    const phase = Math.random() * 10;
    let w = scene.clientWidth;
    let h = scene.clientHeight;
    let pointer: Point | null = null;
    let realUntil = 0;
    let visible = false;
    let frame = 0;
    let last = 0;

    const step = (now: number) => {
      // A frame can be stamped a moment before the event that woke it.
      const dt = Math.min(Math.max(now - last, 0) / 1000, 1 / 30);
      last = now;
      let target = pointer;
      if (!target && wander && now > realUntil) {
        const t = now / 1000 + phase;
        target = {
          x: w * (0.5 + 0.38 * Math.sin(t * 0.7) + 0.06 * Math.sin(t * 2.3)),
          y: h * (0.5 + 0.34 * Math.sin(t * 1.1 + 1)),
        };
      }
      let moving = wander;
      script.current.forEach((actor, i) => {
        const me = states[i];
        const element = elements[i];
        if (!actor.does || !me || !element) return;
        const [x, wished, wanted] = wish(actor, target, w, h);
        // Words sit below the scene, so nothing that roams may cross into them.
        const roams = actor.does === "lie" || actor.does === "flee";
        const lowest =
          h - (actor.y / 100) * h - ((actor.size / 100) * (w + h)) / 4;
        const y = roams ? Math.min(wished, Math.max(0, lowest)) : wished;
        // The short way round.
        const turn = me.turn + ((((wanted - me.turn) % 360) + 540) % 360) - 180;
        const pull = 110 / (actor.lag ?? 1) ** 2;
        const drag = 1.5 * Math.sqrt(pull);
        me.vx += ((x - me.x) * pull - me.vx * drag) * dt;
        me.vy += ((y - me.y) * pull - me.vy * drag) * dt;
        me.vt += ((turn - me.turn) * pull - me.vt * drag) * dt;
        me.x += me.vx * dt;
        me.y += me.vy * dt;
        me.turn += me.vt * dt;
        if (
          Math.abs(me.vx) + Math.abs(me.vy) + Math.abs(me.vt) > 0.6 ||
          Math.abs(x - me.x) + Math.abs(y - me.y) > 0.6
        )
          moving = true;
        let { flip } = actor;
        let lean = 0;
        if (actor.does === "chase") {
          // Runners face the way they go. Drawings of them face right.
          flip = me.vx < -12 ? true : me.vx > 12 ? false : flip;
          actor.flip = flip;
          lean = Math.max(-14, Math.min(14, me.vx / 40));
        }
        element.style.transform = place(me.x, me.y, me.turn + lean, flip);
      });
      frame = moving && visible ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (frame || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };

    const move = (event: PointerEvent) => {
      const rect = scene.getBoundingClientRect();
      pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      wake();
    };
    const leave = () => {
      pointer = null;
      realUntil = performance.now() + 900;
      wake();
    };
    const seen = new IntersectionObserver(
      (entries) => {
        // A busy page hands over several at once, and the last one is true.
        visible = entries.at(-1)!.isIntersecting;
        if (visible) wake();
        else {
          cancelAnimationFrame(frame);
          frame = 0;
        }
      },
      // On a phone only the block in the middle of the screen plays.
      { rootMargin: touch ? "-30% 0px -30% 0px" : "0px" }
    );
    const sized = new ResizeObserver(() => {
      w = scene.clientWidth;
      h = scene.clientHeight;
    });
    seen.observe(scene);
    sized.observe(scene);
    stage.addEventListener("pointermove", move, { passive: true });
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("pointercancel", leave);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      sized.disconnect();
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("pointercancel", leave);
    };
  }, [auto]);

  return (
    <div
      ref={box}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 select-none [container-type:size]",
        className
      )}
    >
      {children}
      <div ref={cast}>
        {actors.map((actor, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
            src={`/art/${actor.art}.${live ? "live." : ""}svg`}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            className="absolute aspect-square max-w-none"
            style={{
              left: `${actor.x}%`,
              top: `${actor.y}%`,
              width: `calc(${actor.size / 2}cqw + ${actor.size / 2}cqh)`,
              transform: place(0, 0, actor.turn ?? 0, actor.flip),
            }}
          />
        ))}
      </div>
    </div>
  );
}
