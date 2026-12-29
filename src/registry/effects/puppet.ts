import { context2d, createStage } from "./stage";

export interface PuppetOptions {
  target?: HTMLElement;
  /** Shirt. */
  color?: string;
  trousers?: string;
  skin?: string;
  ink?: string;
  /** Height with the arm up, in pixels. */
  size?: number;
}

/** Joints, in body heights below the hand that holds on. */
const JOINTS = [
  [0, 0], // 0 holding hand
  [0.02, 0.15], // 1 its elbow
  [0.05, 0.3], // 2 neck
  [0.05, 0.6], // 3 hips
  [0.2, 0.36], // 4 other elbow
  [0.22, 0.5], // 5 other hand
  [0, 0.78], // 6 knee
  [-0.02, 0.96], // 7 foot
  [0.12, 0.78], // 8 knee
  [0.14, 0.96], // 9 foot
  [0.1, 0.17], // 10 head
];
/** Pairs that keep their distance, and how firmly. */
const BONES = [
  [0, 1, 1],
  [1, 2, 1],
  [2, 3, 1],
  [2, 4, 1],
  [4, 5, 1],
  [3, 6, 1],
  [6, 7, 1],
  [3, 8, 1],
  [8, 9, 1],
  [2, 10, 1],
  // Soft ones stop the limbs from folding flat.
  [10, 3, 0.2],
  [7, 3, 0.02],
  [9, 3, 0.02],
  [6, 8, 0.05],
  [7, 9, 0.02],
];
const STEP = 1 / 240;

/** A small man who has hold of your pointer and will not let go. */
export function puppet({
  target,
  color = "#ff5436",
  trousers = "#2a4bff",
  skin = "#ffc99a",
  ink = "#18181b",
  size = 190,
}: PuppetOptions = {}) {
  type Joint = { x: number; y: number; oldX: number; oldY: number };
  let joints: Joint[] = [];
  let holding = false;
  let owed = 0;
  let kick = 0;
  const lengths = BONES.map(([a, b]) =>
    Math.hypot(JOINTS[a][0] - JOINTS[b][0], JOINTS[a][1] - JOINTS[b][1])
  );

  const limb = (
    context: CanvasRenderingContext2D,
    path: number[],
    fill: string,
    width: number
  ) => {
    context.beginPath();
    path.forEach((n, i) => {
      const { x, y } = joints[n];
      if (i) context.lineTo(x, y);
      else context.moveTo(x, y);
    });
    context.strokeStyle = ink;
    context.lineWidth = (width + 0.032) * size;
    context.stroke();
    context.strokeStyle = fill;
    context.lineWidth = width * size;
    context.stroke();
  };
  const blob = (
    context: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    fill: string
  ) => {
    context.beginPath();
    context.arc(x, y, radius * size, 0, Math.PI * 2);
    context.fillStyle = fill;
    context.strokeStyle = ink;
    context.lineWidth = 0.032 * size;
    context.stroke();
    context.fill();
  };

  return createStage({
    target,
    press() {
      kick = 1;
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      if (pointer.inside && !holding) {
        // He may still be falling from last time. Either way, he is back.
        holding = true;
        joints = JOINTS.map(([x, y]) => {
          const atX = pointer.x + x * size;
          const atY = pointer.y + y * size;
          return { x: atX, y: atY, oldX: atX, oldY: atY };
        });
      }
      if (!pointer.inside) holding = false;
      if (!joints.length) return false;

      const hand = joints[0];
      const steps = Math.floor((owed += dt) / STEP);
      owed -= steps * STEP;
      const goX = (pointer.x - hand.x) / (steps || 1);
      const goY = (pointer.y - hand.y) / (steps || 1);
      const drag = Math.exp(-1.5 * STEP);
      const fall = 13 * size * STEP * STEP;
      let motion = 0;
      for (let n = 0; n < steps; n++) {
        for (const joint of joints) {
          const vx = (joint.x - joint.oldX) * drag;
          const vy = (joint.y - joint.oldY) * drag;
          joint.oldX = joint.x;
          joint.oldY = joint.y;
          joint.x += vx;
          joint.y += vy + fall;
          motion = Math.max(motion, Math.abs(vx) + Math.abs(vy));
        }
        // The head would rather be up.
        joints[10].y -= fall * 2.4;
        if (kick) {
          joints[7].x -= size * 0.05;
          joints[9].x += size * 0.05;
          joints[5].y -= size * 0.05;
          kick = 0;
        }
        for (let pass = 0; pass < 6; pass++) {
          if (holding) {
            hand.x = hand.oldX + goX;
            hand.y = hand.oldY + goY;
          }
          BONES.forEach(([a, b, firm], i) => {
            const from = joints[a];
            const to = joints[b];
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const away = Math.hypot(dx, dy) || 1;
            const off = ((away - lengths[i] * size) / away) * firm;
            const held = holding && a === 0;
            const share = held ? 0 : 0.5;
            from.x += dx * off * share;
            from.y += dy * off * share;
            to.x -= dx * off * (1 - share);
            to.y -= dy * off * (1 - share);
          });
        }
      }

      context.lineCap = context.lineJoin = "round";
      const [, , neck, hips, , spare, , leftFoot, , rightFoot, head] = joints;
      limb(context, [2, 4, 5], color, 0.062);
      blob(context, spare.x, spare.y, 0.036, skin);
      limb(context, [3, 8, 9], trousers, 0.072);
      limb(context, [3, 6, 7], trousers, 0.072);
      for (const foot of [leftFoot, rightFoot]) {
        context.beginPath();
        context.ellipse(
          foot.x + 0.025 * size,
          foot.y + 0.01 * size,
          0.065 * size,
          0.036 * size,
          0,
          0,
          Math.PI * 2
        );
        context.fillStyle = ink;
        context.fill();
      }
      limb(context, [2, 3], color, 0.13);
      limb(context, [2, 1, 0], color, 0.062);
      blob(context, hand.x, hand.y, 0.038, skin);

      blob(context, head.x, head.y, 0.095, skin);
      const lean = Math.atan2(head.x - neck.x, neck.y - head.y);
      context.save();
      context.translate(head.x, head.y);
      context.rotate(lean);
      context.scale(size, size);
      context.fillStyle = context.strokeStyle = ink;
      // A flat cap of hair, two eyes looking up at the hand, and a mouth.
      context.beginPath();
      context.arc(0, 0, 0.098, Math.PI * 1.02, Math.PI * 1.98);
      context.quadraticCurveTo(0, -0.085, -0.098, -0.006);
      context.fill();
      const speed = Math.min(Math.hypot(pointer.dx, pointer.dy) / dt / 900, 1);
      for (const side of [-1, 1]) {
        context.beginPath();
        context.arc(side * 0.034 - 0.012, -0.004, 0.012, 0, Math.PI * 2);
        context.fill();
      }
      context.beginPath();
      context.ellipse(
        -0.01,
        0.045,
        0.016 + speed * 0.012,
        0.005 + speed * 0.026,
        0,
        0,
        Math.PI * 2
      );
      context.fill();
      context.restore();

      if (!holding && Math.min(neck.y, hips.y, head.y) > stage.height + size) {
        joints = [];
        return false;
      }
      return holding && motion < 0.004 && !pointer.dx && !pointer.dy
        ? false
        : undefined;
    },
  });
}
