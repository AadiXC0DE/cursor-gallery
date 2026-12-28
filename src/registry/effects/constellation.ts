import { context2d, createStage, ease } from "./stage";

export interface ConstellationOptions {
  target?: HTMLElement;
  /** The lines, and the dots they join. */
  color?: string;
  /** Dots nothing has reached yet. */
  dots?: string;
  /** Distance between dots, in pixels. */
  gap?: number;
  /** How far from the pointer lines are drawn. */
  radius?: number;
}

/** Quiet dots that join up into angular figures near the pointer. */
export function constellation({
  target,
  color = "#ff9a7a",
  dots = "#cbb8ff",
  gap = 66,
  radius = 230,
}: ConstellationOptions = {}) {
  type Star = {
    x: number;
    y: number;
    size: number;
    near: number;
    /** How much of its line to the pointer is drawn. */
    tie: number;
    away: number;
  };
  type Line = { from: Star; to: Star; drawn: number };
  let stars: Star[] = [];
  let lines: Line[] = [];
  let reach = 0;

  const chart = (width: number, height: number) => {
    // The same sky every time, however often the window changes.
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    stars = [];
    lines = [];
    const wanted = Math.min((width * height) / (gap * gap), 700);
    for (let tries = 0; stars.length < wanted && tries < wanted * 12; tries++) {
      const x = random() * width;
      const y = random() * height;
      if (stars.some((star) => Math.hypot(star.x - x, star.y - y) < gap * 0.62))
        continue;
      const size = random() ** 3;
      stars.push({ x, y, size, near: 0, tie: 0, away: 0 });
    }
    // Join two dots only when no third one is closer to both. That leaves
    // open, angular shapes instead of a net.
    const between = (a: Star, b: Star) => Math.hypot(a.x - b.x, a.y - b.y);
    stars.forEach((from, i) => {
      const local = stars.filter((star) => between(from, star) < gap * 2.4);
      for (const to of local) {
        if (stars.indexOf(to) <= i) continue;
        const length = between(from, to);
        const blocked = local.some(
          (star) =>
            star !== from &&
            star !== to &&
            Math.max(between(from, star), between(to, star)) < length
        );
        if (!blocked) lines.push({ from, to, drawn: 0 });
      }
    });
  };

  return createStage({
    target,
    resize: ({ width, height }) => chart(width, height),
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      const wide = pointer.inside ? radius * (pointer.down ? 1.7 : 1) : 0;
      reach += (wide - reach) * ease(9, dt);
      let restless = Math.abs(wide - reach);

      // The pointer is a star too, tied to the three closest.
      const closest: Star[] = [];
      for (const star of stars) {
        star.away = Math.hypot(star.x - pointer.x, star.y - pointer.y);
        if (!pointer.inside || star.away > reach) continue;
        const at = closest.findIndex(({ away }) => star.away < away);
        if (at >= 0) closest.splice(at, 0, star);
        else closest.push(star);
        closest.length = Math.min(closest.length, 3);
      }

      const quiet = new Path2D();
      const lit = new Path2D();
      for (const star of stars) {
        const near = star.away < reach ? 1 : 0;
        const tied = closest.includes(star) ? 1 : 0;
        star.near += (near - star.near) * ease(near ? 14 : 4, dt);
        star.tie += (tied - star.tie) * ease(tied ? 16 : 12, dt);
        restless = Math.max(
          restless,
          Math.abs(near - star.near) * 20,
          Math.abs(tied - star.tie) * 20
        );
        const size = 1.6 + star.size * 2.6 + star.near * 2.6;
        const path = star.near > 0.15 ? lit : quiet;
        path.moveTo(star.x + size, star.y);
        path.arc(star.x, star.y, size, 0, Math.PI * 2);
      }

      context.strokeStyle = color;
      context.lineCap = "round";
      context.lineWidth = 2.5;
      context.beginPath();
      for (const line of lines) {
        const joined = line.from.away < reach && line.to.away < reach;
        if (!joined && !line.drawn) continue;
        if (joined && !line.drawn && line.from.away > line.to.away) {
          // Always drawn outward from the end nearer the pointer.
          const { from } = line;
          line.from = line.to;
          line.to = from;
        }
        const left = (joined ? 1 : 0) - line.drawn;
        const most = (joined ? 4.5 : 1.8) * dt;
        line.drawn += Math.sign(left) * Math.min(Math.abs(left), most);
        if (left) restless = 9;
        const { from, to } = line;
        const along = 1 - (1 - line.drawn) ** 3;
        context.moveTo(from.x, from.y);
        context.lineTo(
          from.x + (to.x - from.x) * along,
          from.y + (to.y - from.y) * along
        );
      }
      context.stroke();

      context.lineWidth = 1.25;
      context.beginPath();
      for (const star of stars) {
        if (star.tie < 0.02) continue;
        context.moveTo(star.x, star.y);
        context.lineTo(
          star.x + (pointer.x - star.x) * star.tie,
          star.y + (pointer.y - star.y) * star.tie
        );
      }
      context.stroke();
      context.fillStyle = dots;
      context.fill(quiet);
      context.fillStyle = color;
      context.fill(lit);
      return restless > 0.2 ? undefined : false;
    },
  });
}
