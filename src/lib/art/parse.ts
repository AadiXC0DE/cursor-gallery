import type { Art, ArtNode, Ease, Loop, Motion, Pose, Track } from "./types";

const TOKEN =
  /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<\/([\w:-]+)\s*>|<([\w:-]+)((?:\s+[\w:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g;
const ATTRIBUTE = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

const decode = (value: string) =>
  value
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

const numbers = (value: string) =>
  value
    .trim()
    .split(/[\s,]+/)
    .map(Number);

/**
 * "rotate: -6 6 -6; y: 0 -1 0". Everything that moves needs the same number of
 * values, because they share one set of keyframes.
 */
function parseTrack(source: string): Track {
  const track: Track = {};
  for (const part of source.split(";")) {
    if (!part.trim()) continue;
    const [name, values] = part.split(":");
    track[name.trim() as keyof Pose] = numbers(values);
  }
  const moving = Object.values(track).filter((v) => new Set(v).size > 1);
  if (moving.some((v) => v.length !== moving[0].length))
    throw new Error(`"${source}" mixes tracks of different lengths`);
  return track;
}

/** "scale: 1.2; rotate: 8" */
function parsePose(source: string): Pose {
  return Object.fromEntries(
    Object.entries(parseTrack(source)).map(([key, values]) => [key, values[0]])
  );
}

function parseMotion(
  attrs: Record<string, string>,
  index: number,
  box: number
): Motion | undefined {
  const { "data-loop": loop, "data-hover": hover, "data-press": press } = attrs;
  if (!loop && !hover && !press) return undefined;
  const origin = attrs["data-origin"]
    ? numbers(attrs["data-origin"])
    : [box / 2, box / 2];
  const motion: Motion = { index, origin: [origin[0], origin[1]] };
  if (hover) motion.hover = parsePose(hover);
  if (press) motion.press = parsePose(press);
  if (loop) {
    const eases = (attrs["data-ease"] ?? "easeInOut").split(/\s+/) as Ease[];
    const parsed: Loop = {
      values: parseTrack(loop),
      duration: Number(attrs["data-dur"] ?? 2),
      delay: Number(attrs["data-delay"] ?? 0),
      ease: eases.length === 1 ? eases[0] : eases,
    };
    if (attrs["data-loop-hover"])
      parsed.hoverValues = parseTrack(attrs["data-loop-hover"]);
    if (attrs["data-dur-hover"])
      parsed.hoverDuration = Number(attrs["data-dur-hover"]);
    if (attrs["data-times"]) parsed.times = numbers(attrs["data-times"]);
    if (attrs["data-rest"]) parsed.rest = parsePose(attrs["data-rest"]);
    motion.loop = parsed;
  }
  return motion;
}

/**
 * Reads one drawing. The format is ordinary SVG plus a handful of `data-`
 * attributes for motion, so the source still opens in any browser or editor.
 */
export function parseArt(id: string, source: string): Art {
  const root: ArtNode = { tag: "#root", attrs: {}, children: [] };
  const stack = [root];
  let box = 34;
  let index = 0;

  TOKEN.lastIndex = 0;
  for (const match of source.matchAll(TOKEN)) {
    const [token, closing, opening, rawAttrs, selfClosing] = match;
    if (token.startsWith("<!--") || token.startsWith("<?")) continue;
    if (closing) {
      const open = stack.pop();
      if (open?.tag !== closing)
        throw new Error(`${id}: </${closing}> closes <${open?.tag}>`);
      continue;
    }
    const attrs: Record<string, string> = {};
    for (const [, name, double, single] of rawAttrs.matchAll(ATTRIBUTE))
      attrs[name] = decode(double ?? single);
    if (opening === "svg" && attrs.viewBox) box = numbers(attrs.viewBox)[2];

    const node: ArtNode = { tag: opening, attrs, children: [] };
    if (opening !== "svg") {
      node.motion = parseMotion(attrs, index, box);
      if (node.motion) index++;
      for (const name of Object.keys(attrs))
        if (name.startsWith("data-")) delete attrs[name];
    }
    stack[stack.length - 1].children.push(node);
    if (!selfClosing) stack.push(node);
  }
  if (stack.length !== 1)
    throw new Error(`${id}: <${stack[stack.length - 1].tag}> is never closed`);

  const svg = root.children.find((node) => node.tag === "svg");
  if (!svg) throw new Error(`${id}: no <svg> element`);

  const meta: Record<string, string> = {};
  for (const [name, value] of Object.entries(svg.attrs))
    if (name.startsWith("data-")) meta[name.slice(5)] = value;
  const hotspot = meta.hotspot ? numbers(meta.hotspot) : [box / 2, box / 2];

  // Paint set on the root (fill="none" and friends) has to survive, because
  // every output writes its own <svg> tag.
  const inherited = Object.fromEntries(
    Object.entries(svg.attrs).filter(
      ([name]) =>
        !name.startsWith("data-") &&
        !["xmlns", "viewBox", "width", "height", "fill"].includes(name)
    )
  );
  const nodes = Object.keys(inherited).length
    ? [{ tag: "g", attrs: inherited, children: svg.children }]
    : svg.children;

  return {
    id,
    box,
    hotspot: [hotspot[0], hotspot[1]],
    bleed: Number(meta.bleed ?? 0),
    pixelated: meta.pixelated !== undefined,
    nodes,
    meta,
  };
}

/**
 * Reads a sprite written as text:
 *
 *   name: Slime
 *   hotspot: 0 0
 *   fps: 3
 *   a: #5ac54f
 *   ---
 *   ..aa..
 *   .aaaa.
 *   ---
 *   ......
 *   aaaaaa
 *
 * Every block after the header is a frame; dots are transparent. A block that
 * starts with "hover" plays instead while the pointer is over a link.
 */
export function parseSprite(id: string, source: string): Art {
  const [header, ...blocks] = source.replace(/\r/g, "").split(/^---\s*$/m);
  const meta: Record<string, string> = {};
  const palette: Record<string, string> = {};
  for (const line of header.split("\n")) {
    const match = line.match(/^([\w-]+):\s*(.+)$/);
    if (!match) continue;
    if (match[1].length === 1) palette[match[1]] = match[2].trim();
    else meta[match[1]] = match[2].trim();
  }

  const frames = blocks
    .map((block) => block.split("\n").filter((line) => line.trim()))
    .filter((rows) => rows.length)
    .map((rows) => {
      const hover = rows[0].trim() === "hover";
      return { hover, rows: hover ? rows.slice(1) : rows };
    });
  const box = Math.max(
    ...frames.map(({ rows }) =>
      Math.max(rows.length, ...rows.map((r) => r.length))
    )
  );

  const draw = (rows: string[]): ArtNode[] => {
    // One path per colour keeps a 16 by 16 sprite to a few hundred bytes.
    const paths: Record<string, string> = {};
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; ) {
        const key = row[x];
        let end = x + 1;
        while (row[end] === key) end++;
        if (key !== "." && key !== " ") {
          if (!palette[key])
            throw new Error(`${id}: "${key}" is not in the palette`);
          paths[key] =
            `${paths[key] ?? ""}M${x} ${y}h${end - x}v1h-${end - x}z`;
        }
        x = end;
      }
    });
    return Object.entries(paths).map(([key, d]) => ({
      tag: "path",
      attrs: { fill: palette[key], d },
      children: [],
    }));
  };

  const idle = frames.filter((frame) => !frame.hover);
  const over = frames.filter((frame) => frame.hover);
  const fps = Number(meta.fps ?? 4);
  const hoverFps = Number(meta["hover-fps"] ?? fps);
  let index = 0;

  const strip = (set: typeof frames, during: "idle" | "over"): ArtNode[] =>
    set.map(({ rows }, frame) => {
      const count = set.length;
      const values = Array.from({ length: count + 1 }, (_, i) =>
        i % count === frame ? 1 : 0
      );
      const hidden = values.map(() => 0);
      const node: ArtNode = {
        tag: "g",
        attrs: { "shape-rendering": "crispEdges" },
        children: draw(rows),
      };
      if (count === 1 && !over.length) return node;
      node.motion = {
        index: index++,
        origin: [box / 2, box / 2],
        loop: {
          values: { opacity: during === "idle" ? values : hidden },
          hoverValues: over.length
            ? { opacity: during === "idle" ? hidden : values }
            : undefined,
          duration: count / (during === "idle" ? fps : hoverFps),
          hoverDuration: over.length ? undefined : count / hoverFps,
          ease: "step",
          delay: 0,
          rest: { opacity: during === "idle" && frame === 0 ? 1 : 0 },
        },
      };
      return node;
    });

  const hotspot = meta.hotspot ? numbers(meta.hotspot) : [0, 0];
  return {
    id,
    box,
    hotspot: [hotspot[0], hotspot[1]],
    bleed: 0,
    pixelated: true,
    nodes: [...strip(idle, "idle"), ...strip(over, "over")],
    meta,
  };
}

/**
 * Gives a sprite something to do when it is pressed. Its frames can't react on
 * their own, so the whole sprite moves: as its `press` line says, or else down
 * by a tenth, towards its tip if it has one and the floor if it doesn't.
 */
export function pressable(art: Art): Art {
  const { box, hotspot, meta, nodes } = art;
  const [x, y] = hotspot;
  const points = Math.hypot(x - box / 2, y - box / 2) > box / 5;
  return {
    ...art,
    nodes: [
      {
        tag: "g",
        attrs: {},
        children: nodes,
        motion: {
          index: nodes.length,
          origin: points ? [x, y] : [box / 2, box],
          press: parsePose(
            meta.press ??
              (points ? "scale: 0.88" : "scaleX: 1.08; scaleY: 0.86")
          ),
        },
      },
    ],
  };
}
