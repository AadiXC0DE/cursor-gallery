import { boxOf, createStage, spring } from "./stage";

export interface BlobOptions {
  target?: HTMLElement;
  /** Tones it reflects, from the sky down to the ground. */
  colors?: string[];
  /** The horizon in the reflection, and the outline. */
  ink?: string;
  /** Width at rest, in pixels. */
  size?: number;
  /** Beads it breaks into. */
  drops?: number;
  /** How much it jiggles, 0 to 1. */
  wobble?: number;
}

/** The shader has room for this many. */
const MOST = 14;
/** Anything larger is a panel, not a button, and nothing runs round it. */
const WIDEST = 420;
const TALLEST = 160;

const VERTEX = `#version 300 es
void main() {
  vec2 at = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(at * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec3 beads[${MOST}];
uniform vec3 tones[3];
uniform vec3 ink;
uniform float height, dpr, line, size;
out vec4 result;
void main() {
  vec2 p = vec2(gl_FragCoord.x, height - gl_FragCoord.y) / dpr;
  float field = 0.0;
  vec2 slope = vec2(0.0);
  for (int i = 0; i < ${MOST}; i++) {
    vec2 to = p - beads[i].xy;
    float r = max(beads[i].z * beads[i].z, 0.001);
    // A soft hill for each bead. They add up, so neighbours run together.
    float hill = exp(1.1 - 1.1 * dot(to, to) / r);
    field += hill;
    slope += 2.2 * hill / r * to;
  }
  if (field < 0.4) { result = vec4(0.0); return; }
  // Distance in from the edge, near enough, in pixels.
  float inside = (field - 1.0) / max(length(slope), 1e-4);
  float cover = smoothstep(-0.6, 0.6, inside * dpr);
  // Stand the drop up: flat on top, falling away to the rim.
  vec2 lean = slope / field * size * 0.42;
  lean /= sqrt(1.0 + dot(lean, lean));
  // What a mirror that shape would see: sky, a horizon, the floor.
  float look = lean.y + 0.2 * lean.x + 0.1 * sin(lean.x * 5.0 + 0.6);
  float soft = max(fwidth(look), 1e-4);
  #define over(at) smoothstep(at - soft, at + soft, look)
  vec3 tone = tones[1];
  tone = mix(tone, tones[0], over(-0.8));
  tone = mix(tone, tones[1], over(-0.28));
  tone = mix(tone, ink, over(0.02));
  tone = mix(tone, tones[2], over(0.3));
  tone = mix(tone, tones[0], over(0.72));
  tone = mix(ink, tone, smoothstep(line - 0.6, line + 0.6, inside));
  result = vec4(tone * cover, cover);
}`;

const rgb = (hex: string) =>
  [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

/** A drop of liquid chrome that breaks into beads and pulls itself together. */
export function blob({
  target,
  colors = ["#ffffff", "#9bd6ff", "#8a93a6"],
  ink = "#18181b",
  size: wanted = 104,
  drops = 9,
  wobble = 0.5,
}: BlobOptions = {}) {
  const count = Math.min(Math.max(Math.round(drops), 1), MOST - 1);
  const beads = Array.from({ length: count + 1 }, (_, i) => ({
    x: spring(),
    y: spring(),
    big: spring(),
    /** Its place round the middle, and how eager it is. */
    angle: i * 2.4,
    pull: i ? 15 - (i / count) * 7.5 : 26,
    share: i ? 0.3 - (i / count) * 0.13 : 0.44,
  }));
  const data = new Float32Array(MOST * 3);
  let gl: WebGL2RenderingContext | null = null;
  let places: Record<string, WebGLUniformLocation | null> = {};
  let size = wanted;
  let here = false;
  let spin = 0;
  let still = 0;
  let clear = true;

  const start = (canvas: HTMLCanvasElement) => {
    gl = canvas.getContext("webgl2", { antialias: false });
    if (!gl) return;
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl = null;
      return;
    }
    gl.useProgram(program);
    for (const name of [
      "beads",
      "tones",
      "ink",
      "height",
      "dpr",
      "line",
      "size",
    ])
      places[name] = gl.getUniformLocation(program, name);
    gl.uniform3fv(
      places.tones,
      [0, 1, 2].flatMap((i) => rgb(colors[i % colors.length]))
    );
    gl.uniform3fv(places.ink, rgb(ink));
  };

  return createStage({
    target,
    resize({ canvas, width, height, dpr }) {
      if (!gl && clear) start(canvas);
      const room = Math.sqrt(width * height) / 520;
      size = wanted * Math.min(Math.max(room, 0.9), 1.6);
      if (!gl) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(places.height, canvas.height);
      gl.uniform1f(places.dpr, dpr);
      gl.uniform1f(places.line, Math.max(size * 0.022, 2));
      gl.uniform1f(places.size, size);
    },
    press({ pointer }) {
      // Hit it and it splashes: everything but the middle flies outward.
      still = 0;
      for (const [i, bead] of beads.entries()) {
        if (!i) {
          bead.big.speed -= size * 3;
          continue;
        }
        const way = Math.atan2(bead.y.at - pointer.y, bead.x.at - pointer.x);
        const from = Math.hypot(bead.y.at - pointer.y, bead.x.at - pointer.x);
        const angle = from > 4 ? way * 0.3 + bead.angle * 0.7 : bead.angle;
        const force = size * (21 + (i % 3) * 7);
        bead.x.speed += Math.cos(angle) * force;
        bead.y.speed += Math.sin(angle) * force;
      }
    },
    destroy() {
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      gl = null;
      places = {};
    },
    frame(stage, dt) {
      if (!gl) return false;
      const { pointer } = stage;
      if (pointer.inside && !here && beads[0].big.at < 1)
        for (const { x, y } of beads) {
          x.at = pointer.x;
          y.at = pointer.y;
          x.speed = y.speed = 0;
        }
      here = pointer.inside;
      still = pointer.dx || pointer.dy || pointer.down ? 0 : still + dt;

      let box = pointer.over?.isConnected ? boxOf(stage, pointer.over) : null;
      if (box && (box.width > WIDEST || box.height > TALLEST)) box = null;
      // It turns over slowly, and stops once it has been left alone.
      const lively = Math.max(1 - Math.max(still - 1.2, 0) / 1.2, 0);
      spin += dt * (box ? 2.6 : 1.5) * lively;

      let restless = lively > 0 ? 1 : 0;
      const lead = beads[0];
      beads.forEach((bead, i) => {
        const { x, y, big, pull, share } = bead;
        let goX = pointer.x;
        let goY = pointer.y;
        let goal = here ? size * share : 0;
        if (box) {
          // Runs round a link like mercury round the rim of a plate.
          const turn = (((spin * 0.16 + i / beads.length) % 1) + 1) % 1;
          const wide = box.width + size * 0.12;
          const high = box.height + size * 0.12;
          let along = turn * (wide + high) * 2;
          const left = box.x + box.width / 2 - wide / 2;
          const top = box.y + box.height / 2 - high / 2;
          if (along < wide) [goX, goY] = [left + along, top];
          else if ((along -= wide) < high)
            [goX, goY] = [left + wide, top + along];
          else if ((along -= high) < wide)
            [goX, goY] = [left + wide - along, top + high];
          else [goX, goY] = [left, top + high - (along - wide)];
          goal = here ? Math.min(size * 0.14, box.height * 0.3) : 0;
        } else if (i) {
          const out = size * 0.26 * (0.6 + 0.4 * lively);
          goX = lead.x.at + Math.cos(bead.angle + spin) * out;
          goY = lead.y.at + Math.sin(bead.angle + spin) * out;
        }
        const bounce = 0.15 + wobble * (i ? 0.4 : 0.3);
        x.to(goX, box ? 16 : pull, bounce, dt);
        y.to(goY, box ? 16 : pull, bounce, dt);
        big.to(goal, 13, 0.3 + wobble * 0.3, dt);
        restless = Math.max(
          restless,
          Math.abs(x.at - goX) + Math.abs(y.at - goY),
          (Math.abs(x.speed) + Math.abs(y.speed)) / 10,
          Math.abs(big.at - goal) + Math.abs(big.speed) / 10
        );
        data[i * 3] = x.at;
        data[i * 3 + 1] = y.at;
        data[i * 3 + 2] = Math.max(big.at, 0);
      });
      clear = false;
      gl.uniform3fv(places.beads, data);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return restless > 0.12 ? undefined : false;
    },
  });
}
