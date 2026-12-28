import { createStage, type Stage } from "./stage";

export interface FluidOptions {
  target?: HTMLElement;
  /** Up to three inks. The brush moves on to the next as it travels. */
  colors?: string[];
  /** Radius of the brush, in pixels. */
  size?: number;
  /** How hard the ink curls. */
  swirl?: number;
  /** Seconds before the ink has shrunk away. */
  life?: number;
}

const VERTEX = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Shared by every pass. l, r, b and t read a cell's four neighbours. */
const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
out vec4 result;
uniform sampler2D field, extra;
uniform vec2 texel, size;
uniform float dt;
#define l(at) texture(field, at - vec2(texel.x, 0.0))
#define r(at) texture(field, at + vec2(texel.x, 0.0))
#define b(at) texture(field, at - vec2(0.0, texel.y))
#define t(at) texture(field, at + vec2(0.0, texel.y))
`;

const SHADERS = {
  /** Paint a value along the line between two pointer positions. */
  splat: `
uniform vec4 value;
uniform vec2 from, to;
uniform float radius, burst, hard;
void main() {
  vec2 p = uv * size - from, line = to - from;
  vec2 away = p - line * clamp(dot(p, line) / max(dot(line, line), 1e-4), 0.0, 1.0);
  float d = length(away) / radius;
  float amount = mix(exp(-d * d), 1.0 - smoothstep(0.7, 1.0, d), hard);
  result = mix(texture(field, uv), value + vec4(away / radius * burst, 0.0, 0.0), amount);
}`,
  /** Spinning cells get a shove that keeps small eddies alive. */
  curl: `
uniform float swirl;
float spin(vec2 at) { return r(at).y - l(at).y - t(at).x + b(at).x; }
void main() {
  vec2 dx = vec2(texel.x, 0.0), dy = vec2(0.0, texel.y);
  vec2 slope = vec2(abs(spin(uv + dy)) - abs(spin(uv - dy)), abs(spin(uv - dx)) - abs(spin(uv + dx)));
  vec2 shove = slope / (length(slope) + 0.01) * spin(uv) * swirl * dt;
  result = vec4(clamp(texture(field, uv).xy + shove, -2400.0, 2400.0), 0.0, 1.0);
}`,
  divergence: `
void main() { result = vec4((r(uv).x - l(uv).x + t(uv).y - b(uv).y) * 0.5, 0.0, 0.0, 1.0); }`,
  pressure: `
void main() {
  result = vec4((l(uv).x + r(uv).x + b(uv).x + t(uv).x - texture(extra, uv).x) * 0.25, 0.0, 0.0, 1.0);
}`,
  project: `
void main() {
  vec2 push = vec2(r(uv).x - l(uv).x, t(uv).x - b(uv).x) * 0.5;
  result = vec4(texture(extra, uv).xy - push, 0.0, 1.0);
}`,
  drift: `
void main() { result = texture(field, uv - texture(extra, uv).xy * dt / size) * exp(-0.6 * dt); }`,
  /** Move the ink, soften it, then pull it toward all or nothing. Together they act like surface tension. */
  ink: `
uniform float fade;
void main() {
  vec3 d = texture(field, uv - texture(extra, uv).xy * dt / size).rgb;
  vec3 near = (l(uv) + r(uv) + b(uv) + t(uv)).rgb * 0.25;
  d = mix(d, near, 1.0 - exp(-14.0 * dt));
  d = mix(d, smoothstep(0.05, 0.85, d), 1.0 - exp(-11.0 * dt));
  // Inks never mix: where two meet, the stronger one takes over.
  float top = max(d.r, max(d.g, d.b));
  d *= mix(step(top - 1e-3, d), vec3(1.0), exp(-24.0 * dt));
  result = vec4(max(d - fade * dt, 0.0), 1.0);
}`,
  show: `
uniform vec3 inks[3];
void main() {
  vec3 d = texture(field, uv).rgb;
  float all = d.r + d.g + d.b;
  float soft = max(fwidth(all) * 0.75, 0.01);
  float cover = smoothstep(0.34 - soft, 0.34 + soft, all);
  vec3 w = pow(d + 1e-4, vec3(10.0));
  result = vec4((inks[0] * w.r + inks[1] * w.g + inks[2] * w.b) / (w.r + w.g + w.b) * cover, cover);
}`,
};

type Name = keyof typeof SHADERS;
type Uniforms = Record<string, number | number[] | WebGLTexture>;
interface Buffer {
  texture: WebGLTexture;
  frame: WebGLFramebuffer;
  width: number;
  height: number;
}

const rgb = (hex: string) =>
  [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

/** Flat ink in moving water, simulated on the graphics card. */
export function fluid({
  target,
  colors = ["#ff5436", "#ffb81f", "#ffc4d1"],
  size = 30,
  swirl = 5,
  life = 6,
}: FluidOptions = {}) {
  let gl: WebGL2RenderingContext | null = null;
  let started = false;
  const programs = {} as Record<Name, WebGLProgram>;
  const places = {} as Record<Name, Map<string, WebGLUniformLocation>>;
  // Pairs: read from the first, write to the second, swap.
  let flow: Buffer[] = [];
  let press: Buffer[] = [];
  let ink: Buffer[] = [];
  let spread: Buffer[] = [];
  let area = "";
  let quiet = Infinity;
  let travelled = 0;
  let stroke = 0;
  let turn = 0;
  let splashed = false;

  const inks = [0, 1, 2].flatMap((i) => rgb(colors[i % colors.length]));
  const dip = () => [0, 1, 2].map((i) => Number(i === turn % 3)).concat(1);

  const compile = (gl: WebGL2RenderingContext) =>
    (Object.keys(SHADERS) as Name[]).every((name) => {
      const program = gl.createProgram();
      for (const [type, source] of [
        [gl.VERTEX_SHADER, VERTEX],
        [gl.FRAGMENT_SHADER, HEAD + SHADERS[name]],
      ] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
      programs[name] = program;
      places[name] = new Map();
      const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < count; i++) {
        const key = gl.getActiveUniform(program, i)!.name;
        places[name].set(
          key.replace("[0]", ""),
          gl.getUniformLocation(program, key)!
        );
      }
      return true;
    });

  const start = ({ canvas }: Stage) => {
    started = true;
    const found = canvas.getContext("webgl2", {
      antialias: false,
      depth: false,
    });
    if (found?.getExtension("EXT_color_buffer_float") && compile(found))
      gl = found;
  };

  const buffer = (
    gl: WebGL2RenderingContext,
    width: number,
    height: number
  ): Buffer => {
    const texture = gl.createTexture();
    const frame = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, width, height);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0
    );
    return { texture, frame, width, height };
  };

  /** Run one shader over a buffer, or over the canvas. */
  const run = (name: Name, into: Buffer | null, uniforms: Uniforms) => {
    if (!gl) return;
    gl.useProgram(programs[name]);
    let unit = 0;
    for (const key in uniforms) {
      const value = uniforms[key];
      const place = places[name].get(key);
      if (!place) continue;
      if (typeof value === "number") gl.uniform1f(place, value);
      else if (!Array.isArray(value)) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, value);
        gl.uniform1i(place, unit++);
      } else if (value.length === 2) gl.uniform2fv(place, value);
      else if (value.length === 4) gl.uniform4fv(place, value);
      else gl.uniform3fv(place, value);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, into && into.frame);
    gl.viewport(
      0,
      0,
      into ? into.width : gl.drawingBufferWidth,
      into ? into.height : gl.drawingBufferHeight
    );
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  /** The same over a pair, reading its front buffer unless told otherwise. */
  const pass = (name: Name, pair: Buffer[], uniforms: Uniforms) => {
    run(name, pair[1], { field: pair[0].texture, ...uniforms });
    pair.reverse();
  };

  return createStage({
    target,
    resize(stage) {
      if (!started) start(stage);
      const next = `${stage.width}x${stage.height}`;
      if (!gl || area === next || !stage.width || !stage.height) return;
      area = next;
      quiet = Infinity;
      for (const { texture, frame } of [flow, press, ink, spread].flat()) {
        gl.deleteTexture(texture);
        gl.deleteFramebuffer(frame);
      }
      const grid = (rows: number, count: number) =>
        Array.from({ length: count }, () =>
          buffer(gl!, Math.round((rows * stage.width) / stage.height), rows)
        );
      // Water moves on a coarse grid, ink on a fine one.
      const coarse = Math.max(Math.min(Math.round(stage.height / 6), 112), 8);
      flow = grid(coarse, 2);
      press = grid(coarse, 2);
      spread = grid(coarse, 1);
      ink = grid(Math.max(Math.min(Math.round(stage.height), 640), 8), 2);
    },
    press() {
      splashed = true;
    },
    frame(stage, dt) {
      if (!gl || !flow.length) return false;
      const { pointer, width, height } = stage;
      const whole = [width, height];
      const texel = [1 / flow[0].width, 1 / flow[0].height];
      const x = pointer.x;
      const y = height - pointer.y;
      const moved = Math.hypot(pointer.dx, pointer.dy);

      const splat = (
        pair: Buffer[],
        value: number[],
        radius: number,
        from: number[],
        to: number[],
        burst = 0
      ) =>
        pass("splat", pair, {
          size: whole,
          value,
          radius,
          from,
          to,
          burst,
          hard: pair === ink ? 1 : 0,
        });

      if (pointer.inside && moved > 0.3) {
        quiet = 0;
        travelled += moved;
        stroke += moved;
        if (travelled > 620) {
          travelled = 0;
          turn++;
        }
        const from = [x - pointer.dx, y + pointer.dy];
        // Less than the pointer's own speed, so ink is left behind it.
        const drag = 0.42 / dt;
        // A swimming stroke, side to side, so eddies peel off both edges.
        const sway = Math.cos(stroke / (size * 2.4)) * drag * 1.1;
        const push = [
          pointer.dx * drag + pointer.dy * sway,
          pointer.dx * sway - pointer.dy * drag,
          0,
          1,
        ];
        const wide = size * Math.min(0.35 + moved / dt / 900, 1);
        splat(flow, push, size, from, [x, y]);
        splat(ink, dip(), wide, from, [x, y]);
      }
      if (splashed) {
        splashed = false;
        quiet = travelled = 0;
        turn++;
        splat(flow, [0, 0, 0, 1], size * 3.4, [x, y], [x, y], 1100);
        splat(ink, dip(), size * 2, [x, y], [x, y]);
        for (let i = 0; i < 9; i++) {
          const angle = ((i + Math.random() * 0.8) / 9) * Math.PI * 2;
          const reach = size * (2.4 + Math.random() * 2.2);
          const ux = Math.cos(angle);
          const uy = Math.sin(angle);
          const at = [x + ux * reach, y + uy * reach];
          const kick = 500 + Math.random() * 500;
          splat(flow, [ux * kick, uy * kick, 0, 1], size * 0.9, at, at);
          splat(ink, dip(), size * (0.2 + Math.random() * 0.4), at, at);
        }
      }

      quiet += dt;
      if (quiet > life + 1) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return false;
      }

      pass("curl", flow, { texel, dt, swirl });
      run("divergence", spread[0], { field: flow[0].texture, texel });
      for (let i = 0; i < 18; i++)
        pass("pressure", press, { extra: spread[0].texture, texel });
      pass("project", flow, {
        field: press[0].texture,
        extra: flow[0].texture,
        texel,
      });
      pass("drift", flow, { extra: flow[0].texture, size: whole, dt });
      pass("ink", ink, {
        extra: flow[0].texture,
        size: whole,
        dt,
        texel: [1 / ink[0].width, 1 / ink[0].height],
        fade: 0.66 / life,
      });
      run("show", null, { field: ink[0].texture, inks });
    },
    destroy() {
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    },
  });
}
