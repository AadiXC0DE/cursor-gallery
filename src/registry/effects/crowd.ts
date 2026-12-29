import { context2d, createStage, ease, spring } from "./stage";

export interface CrowdOptions {
  target?: HTMLElement;
  /** Coats, shared out among them. */
  colors?: string[];
  ink?: string;
  /** The finger. */
  skin?: string;
  /** Its sleeve. */
  sleeve?: string;
  /** Height of a person on a small card, in pixels. */
  size?: number;
  /** How close the finger gets before they run, in pixels. */
  reach?: number;
}

const SKINS = ["#ffc99a", "#c98a5b", "#7a4a32", "#ffdcc0"];
const HAIR = ["#18181b", "#5a3420", "#b5541c", "#18181b"];
/** One person for every this many square heights. */
const ROOM = 3.4;

/** A crowd that runs from a giant finger, and creeps back when it is still. */
export function crowd({
  target,
  colors = ["#ff5436", "#2a4bff", "#ffffff", "#1f7a4a"],
  ink = "#18181b",
  skin = "#ffb38a",
  sleeve = "#2a4bff",
  size: wanted = 27,
  reach: near = 95,
}: CrowdOptions = {}) {
  type Person = {
    x: number;
    y: number;
    vx: number;
    vy: number;
    homeX: number;
    homeY: number;
    /** Where in its step it is. */
    leg: number;
    look: number;
    /** 1 when terrified. */
    fear: number;
    /** Seconds left flat on the floor. */
    flat: number;
    up: ReturnType<typeof spring>;
    nerve: number;
    face: number;
  };
  let people: Person[] = [];
  let size = wanted;
  let reach = near;
  const lift = spring(1);
  const lean = spring(0);
  let still = 0;
  let tipX = 0;
  let tipY = 0;
  let shock = 0;

  const drawPerson = (context: CanvasRenderingContext2D, person: Person) => {
    const { look, fear } = person;
    const pace = Math.hypot(person.vx, person.vy);
    const run = Math.min(pace / 90, 1);
    const swing = Math.sin(person.leg);
    const tall = Math.max(person.up.at, 0.12);
    const s = size;
    const wide = 1 + (1 - tall) * 0.9;
    const bob = Math.abs(swing) * run * s * 0.09;
    const px = (x: number) => person.x + x * s * wide * person.face;
    const py = (y: number) => person.y - bob * tall + y * s * tall;
    const lead = run * 0.1;
    context.strokeStyle = ink;
    context.lineWidth = s * 0.11;
    context.beginPath();
    context.moveTo(px(-0.05), py(-0.34));
    context.lineTo(
      px(-0.07 + swing * run * 0.24),
      py(-Math.max(-swing, 0) * run * 0.12)
    );
    context.moveTo(px(0.05), py(-0.34));
    context.lineTo(
      px(0.07 - swing * run * 0.24),
      py(-Math.max(swing, 0) * run * 0.12)
    );
    context.stroke();
    // Arms go up when things get bad.
    const wave = Math.sin(person.leg * 1.3) * 0.08;
    const hand = -0.36 - fear * 0.62;
    context.beginPath();
    context.moveTo(px(-0.12 + lead), py(-0.58));
    context.lineTo(px(-0.27 - fear * 0.06 + wave), py(hand));
    context.moveTo(px(0.12 + lead), py(-0.58));
    context.lineTo(px(0.27 + fear * 0.06 + wave), py(hand + wave));
    context.strokeStyle = ink;
    context.lineWidth = s * 0.15;
    context.stroke();
    context.strokeStyle = colors[look % colors.length];
    context.lineWidth = s * 0.08;
    context.stroke();
    context.beginPath();
    context.moveTo(px(-0.13 + lead), py(-0.66));
    context.lineTo(px(0.13 + lead), py(-0.66));
    context.lineTo(px(0.17), py(-0.27));
    context.lineTo(px(-0.17), py(-0.27));
    context.closePath();
    context.strokeStyle = ink;
    context.lineWidth = s * 0.08;
    context.stroke();
    context.fillStyle = colors[look % colors.length];
    context.fill();
    const headX = px(lead * 1.6);
    const headY = py(-0.82);
    const r = s * 0.165;
    context.beginPath();
    context.ellipse(headX, headY, r * wide, r * Math.max(tall, 0.4), 0, 0, 7);
    context.stroke();
    context.fillStyle = SKINS[(look >> 2) % SKINS.length];
    context.fill();
    context.fillStyle = HAIR[(look >> 4) % HAIR.length];
    context.beginPath();
    context.ellipse(
      headX,
      headY,
      r * wide,
      r * Math.max(tall, 0.4),
      0,
      Math.PI * 1.02,
      Math.PI * 1.98
    );
    context.fill();
    context.fillStyle = ink;
    context.beginPath();
    const eye = s * 0.026;
    for (const at of [0.01, 0.085])
      context.rect(
        headX + at * s * person.face - eye,
        headY + s * 0.01,
        eye * 2,
        eye * 2.4
      );
    if (fear > 0.4)
      context.ellipse(
        headX + 0.05 * s * person.face,
        headY + s * 0.1,
        s * 0.03,
        s * 0.045,
        0,
        0,
        7
      );
    context.fill();
  };

  return createStage({
    target,
    resize({ width, height }) {
      // Bigger on a big page, or they would be ants.
      const room = Math.sqrt(width * height) / 560;
      const scale = Math.min(Math.max(room, 1), 1.5);
      size = wanted * scale;
      reach = near * scale;
      const many = Math.min(
        Math.round((width * height) / (size * size * ROOM)),
        240
      );
      // An even scatter with the rows shaken out, the same every time.
      const loose = 1.5 / Math.sqrt(many || 1);
      const shake = (i: number) =>
        Math.abs((Math.sin(i * 127.1) * 43758.5) % 1) * loose;
      people = Array.from({ length: many }, (_, i) => {
        const x =
          ((i * 0.7548777 + 0.31 + shake(i)) % 1) * (width - size) + size / 2;
        const y =
          ((i * 0.5698403 + 0.17 + shake(i + 400)) % 1) *
            (height - size * 1.3) +
          size * 1.15;
        const up = spring(1);
        return {
          x,
          y,
          vx: 0,
          vy: 0,
          homeX: x,
          homeY: y,
          leg: i,
          look: (i * 37) % 97,
          fear: 0,
          flat: 0,
          up,
          nerve: 0.8 + ((i * 0.618) % 1) * 0.5,
          face: i % 2 ? 1 : -1,
        };
      });
    },
    press() {
      shock = 1;
      still = 0;
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, width, height } = stage;
      context.clearRect(0, 0, width, height);
      still = pointer.dx || pointer.dy || pointer.down ? 0 : still + dt;
      if (pointer.inside) {
        tipX = pointer.x;
        tipY = pointer.y;
      }
      const long = height + size * 9;
      const hover = pointer.down ? 0 : (size * 1.1) / long;
      lift.to(pointer.inside ? hover : 1.1, pointer.down ? 60 : 19, 0.1, dt);
      lean.to(
        Math.max(Math.min(pointer.dx / dt / 2600, 0.5), -0.5),
        12,
        0.4,
        dt
      );
      const landed = shock > 0 && lift.at < 0.03;

      // Bold after a while: they come and stand round it for a look.
      const brave = pointer.inside ? Math.min(Math.max(still - 0.7, 0), 1) : 0;
      const wide = reach * (pointer.down ? 1.9 : 1) * (1 - brave * 0.42);
      let busy = false;
      for (const person of people) {
        if (person.flat > 0) {
          person.flat -= dt;
          person.up.to(0.12, 40, 0.2, dt);
          person.vx = person.vy = 0;
          busy = true;
          continue;
        }
        person.up.to(1, 20, 0.5, dt);
        const dx = person.x - tipX;
        // The floor is seen at a slant, so up and down counts for more.
        const dy = (person.y - tipY) * 1.25;
        const away = Math.hypot(dx, dy) || 1;
        if (landed && away < size * 1.25) {
          person.flat = 0.9 + person.nerve * 0.5;
          continue;
        }
        if (landed && away < reach * 2.2) {
          // Everyone else leaves the ground.
          person.up.speed += 7 * (1 - away / (reach * 2.2));
          person.fear = 1;
        }
        const danger = wide * person.nerve;
        let goX = 0;
        let goY = 0;
        const scared = pointer.inside && away < danger;
        if (scared) {
          const fast = size * 9.5 * (1.25 - (away / danger) * 0.7);
          goX = (dx / away) * fast;
          goY = (dy / away) * fast * 0.8;
        } else {
          // Gawpers walk in from further out. The rest go home.
          const nosy = brave > 0 && away < reach * 3.2;
          const ring = danger + size * 0.7;
          const toX = nosy ? tipX + (dx / away) * ring : person.homeX;
          const toY = nosy ? tipY + ((dy / away) * ring) / 1.25 : person.homeY;
          const wayX = toX - person.x;
          const wayY = toY - person.y;
          const far = Math.hypot(wayX, wayY);
          const wait = pointer.inside && !nosy && away < reach * 1.7;
          if (far > size * 0.3 && !wait) {
            const walk = Math.min(size * 1.9, far * 3);
            goX = (wayX / far) * walk;
            goY = (wayY / far) * walk;
          }
        }
        person.fear +=
          ((scared && brave < 0.5 ? 1 : 0) - person.fear) *
          ease(scared ? 14 : 2.5, dt);
        // Nobody stands on anybody.
        for (const other of people) {
          const ox = person.x - other.x;
          if (ox > size * 0.6 || ox < -size * 0.6 || other === person) continue;
          const oy = person.y - other.y;
          const close = Math.abs(ox) + Math.abs(oy) * 1.4;
          if (close < size * 0.6) {
            const shove = (size * 0.6 - close) * 7;
            goX +=
              (ox < 0 || (!ox && person.look > other.look) ? -1 : 1) * shove;
            goY += (oy < 0 ? -1 : 1) * shove * 0.6;
          }
        }
        const grip = ease(scared ? 12 : 7, dt);
        person.vx += (goX - person.vx) * grip;
        person.vy += (goY - person.vy) * grip;
        const pace = Math.hypot(person.vx, person.vy);
        if (pace < 5 && !scared) person.vx = person.vy = 0;
        else busy = true;
        if (person.fear > 0.03) busy = true;
        else person.fear = 0;
        if (Math.abs(person.up.at - 1) + Math.abs(person.up.speed) > 0.02)
          busy = true;
        person.x = Math.min(
          Math.max(person.x + person.vx * dt, size * 0.4),
          width - size * 0.4
        );
        person.y = Math.min(
          Math.max(person.y + person.vy * dt, size * 1.05),
          height - 4
        );
        person.leg += (pace / size) * 3.4 * dt + person.fear * 9 * dt;
        if (Math.abs(person.vx) > 12) person.face = Math.sign(person.vx);
        else if (brave > 0.5 && pace < 5) person.face = dx < 0 ? 1 : -1;
      }
      if (landed) shock = 0;

      people.sort((a, b) => a.y - b.y);
      context.lineCap = context.lineJoin = "round";
      // Its shadow lies on the floor, under everyone's feet.
      if (lift.at < 1) {
        const close = Math.max(1 - lift.at, 0);
        context.fillStyle = "rgba(24,24,27,.2)";
        context.beginPath();
        context.ellipse(
          tipX,
          tipY,
          size * 1.5 * close,
          size * 0.72 * close,
          0,
          0,
          7
        );
        context.fill();
      }
      const front = people.findIndex(({ y }) => y > tipY);
      const split = front < 0 ? people.length : front;
      for (let i = 0; i < split; i++) drawPerson(context, people[i]);

      if (lift.at < 1.05) {
        const w = size * 0.92;
        const press = Math.max(0.05 - lift.at, 0) * 2;
        context.save();
        context.translate(tipX, tipY - lift.at * long);
        context.rotate(lean.at * 0.35);
        context.scale(1 + press, 1 - press);
        context.lineWidth = size * 0.13;
        context.strokeStyle = ink;
        context.fillStyle = skin;
        // Curled knuckles behind, then the finger, then the cuff.
        const top = -size * 5.2;
        context.beginPath();
        context.roundRect(w * 0.5, top - size * 0.8, w * 3.1, size * 2.3, size);
        context.stroke();
        context.fill();
        context.beginPath();
        for (const at of [1.55, 2.6]) {
          context.moveTo(w * at, top + size * 1.44);
          context.lineTo(w * at, top + size * 0.5);
        }
        context.stroke();
        context.beginPath();
        context.moveTo(-w, top - size);
        context.lineTo(-w * 0.92, -w * 0.9);
        context.bezierCurveTo(
          -w * 0.9,
          w * 0.28,
          w * 0.9,
          w * 0.28,
          w * 0.92,
          -w * 0.9
        );
        context.lineTo(w, top + size * 0.6);
        context.lineTo(w * 3.6, top - size);
        context.stroke();
        context.fill();
        context.beginPath();
        context.moveTo(-w * 0.5, -size * 2.5);
        context.quadraticCurveTo(0, -size * 2.32, w * 0.5, -size * 2.5);
        context.moveTo(-w * 0.42, -size * 2.75);
        context.quadraticCurveTo(0, -size * 2.6, w * 0.42, -size * 2.75);
        context.stroke();
        context.fillStyle = "#ffffff";
        context.beginPath();
        context.roundRect(
          -w * 0.55,
          -size * 1.32,
          w * 1.1,
          size * 0.98,
          w * 0.5
        );
        context.stroke();
        context.fill();
        context.beginPath();
        context.rect(-w * 1.5, top - size * 2.1, w * 5.4, size * 1.3);
        context.stroke();
        context.fill();
        context.fillStyle = sleeve;
        context.beginPath();
        context.rect(
          -w * 1.2,
          top - size * 2.1 - long * 1.3,
          w * 4.8,
          long * 1.3
        );
        context.stroke();
        context.fill();
        context.restore();
      }
      for (let i = split; i < people.length; i++)
        drawPerson(context, people[i]);

      const moving =
        Math.abs(lift.speed) + Math.abs(lean.speed) > 0.01 ||
        (pointer.inside && still < 1.8);
      return busy || moving ? undefined : false;
    },
  });
}
