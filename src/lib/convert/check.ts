import { KEYWORDS } from "@/lib/css-keywords";

const NAMES = new Set([
  ...KEYWORDS.flatMap(({ items }) => items.map(({ name }) => name)),
  "inherit",
  "initial",
  "unset",
  "revert",
  "revert-layer",
]);

export interface CursorImage {
  /** The url() or image-set() exactly as written. */
  source: string;
  /** The address inside it, or the first one of an image-set. */
  url: string;
  x?: number;
  y?: number;
}

export interface Parsed {
  images: CursorImage[];
  keyword?: string;
  problems: string[];
}

/** Splits on commas that are not inside brackets or quotes. */
function split(text: string, on: RegExp) {
  const parts: string[] = [];
  let depth = 0;
  let quote = "";
  let part = "";
  for (let i = 0; i < text.length; i++) {
    const letter = text[i];
    if (quote) {
      if (letter === "\\") part += text[i++];
      else if (letter === quote) quote = "";
    } else if (letter === '"' || letter === "'") quote = letter;
    else if (letter === "(") depth++;
    else if (letter === ")") depth--;
    if (!quote && !depth && on.test(letter)) {
      parts.push(part);
      part = "";
    } else part += text[i] ?? "";
  }
  parts.push(part);
  return { parts: parts.map((p) => p.trim()), open: depth !== 0 || !!quote };
}

const address = (source: string) => {
  const inner = source.match(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/i);
  if (inner) return (inner[1] ?? inner[2] ?? inner[3] ?? "").trim();
  return source.match(/["']([^"']+)["']/)?.[1] ?? "";
};

/** Reads a `cursor` declaration, a whole rule, a bare value or a bare url. */
export function parseCursor(input: string): Parsed {
  let text = input.replace(/\/\*[\s\S]*?\*\//g, " ").trim();
  const declared = text.match(/(?:^|[{;\s])cursor\s*:\s*([\s\S]*)$/i);
  if (declared) text = split(declared[1], /[;}]/).parts[0];
  text = text.replace(/;\s*$/, "").replace(/\s*!important\s*$/i, "");
  // A bare address is a fair thing to paste.
  if (/^(https?:|data:|blob:|\.{0,2}\/)\S*$/i.test(text))
    text = `url("${text}")`;

  const problems: string[] = [];
  const images: CursorImage[] = [];
  let keyword: string | undefined;
  if (!text) return { images, problems: ["There is nothing here to check."] };
  const { parts, open } = split(text, /,/);
  if (open) problems.push("A bracket or a quote is opened and never closed.");
  parts.forEach((part, i) => {
    const last = i === parts.length - 1;
    if (!part) {
      problems.push("There is a comma with nothing after it.");
      return;
    }
    if (/^(url|image-set|-webkit-image-set)\(/i.test(part)) {
      const [source, ...rest] = split(part, /\s/).parts.filter(Boolean);
      const image: CursorImage = { source, url: address(source) };
      if (!image.url) problems.push("The url() is empty.");
      if (rest.length === 1)
        problems.push(
          `The hotspot needs two numbers, and there is only one: ${rest[0]}.`
        );
      else if (rest.length > 2)
        problems.push(
          `Only two numbers may follow the image. Found: ${rest.join(" ")}. A comma may be missing.`
        );
      else if (rest.some((n) => !/^[+-]?(\d+\.?\d*|\.\d+)$/.test(n)))
        problems.push(
          `The hotspot is two plain numbers without units, not “${rest.join(" ")}”.`
        );
      if (rest.length >= 2) {
        const [x, y] = rest.map(parseFloat);
        if (Number.isFinite(x) && Number.isFinite(y))
          Object.assign(image, { x, y });
      }
      images.push(image);
      return;
    }
    const name = part.toLowerCase();
    if (!NAMES.has(name))
      problems.push(
        name === "hand"
          ? "“hand” was an old Internet Explorer word. The real one is pointer."
          : `“${part}” is not a cursor keyword.`
      );
    else if (!last) problems.push(`The keyword has to come last: ${part}.`);
    else keyword = name;
  });
  if (!keyword && images.length && !problems.length)
    problems.push(
      "There is no fallback keyword at the end, so browsers ignore the whole line."
    );
  return { images, keyword, problems };
}

/** The file type an address claims to be, from its ending or its data type. */
export const fileType = (url: string): string => {
  const data = url.match(/^data:image\/([\w.+-]+)/i)?.[1].toLowerCase();
  const name =
    data ??
    url
      .split(/[?#]/)[0]
      .match(/\.(\w+)$/)?.[1]
      ?.toLowerCase() ??
    "";
  return (
    {
      "svg+xml": "svg",
      jpeg: "jpg",
      "x-icon": "ico",
      "vnd.microsoft.icon": "ico",
      "x-win-bitmap": "cur",
    }[name] ?? name
  );
};

/** What is known about each file type as a CSS cursor. */
export const TYPES: Record<string, { ok: boolean; note: string }> = {
  png: { ok: true, note: "PNG works in Chrome, Edge, Firefox and Safari." },
  svg: {
    ok: true,
    note: "SVG works if the file itself states a width and a height. Without them the browser may skip it. A PNG is the safer choice.",
  },
  cur: {
    ok: true,
    note: "CUR works, and brings its own hotspot. Two numbers in the CSS overrule it.",
  },
  ico: { ok: true, note: "ICO works, but it has no hotspot of its own." },
  gif: { ok: true, note: "GIF works, but it stays on its first frame." },
  jpg: {
    ok: true,
    note: "JPG works, but it can’t be see-through, so you point with a solid rectangle.",
  },
  webp: {
    ok: true,
    note: "WebP works in current browsers. If it is animated, it stays still.",
  },
  avif: { ok: true, note: "AVIF works only where the browser reads AVIF." },
  ani: {
    ok: false,
    note: "ANI is for Windows itself. Browsers only have to read still images, so use a PNG or a CUR.",
  },
};

/** The same cursor, written so that every browser accepts it. */
export function fixCursor(
  parsed: Parsed,
  sizes: ({ width: number; height: number } | undefined)[] = []
) {
  const images = parsed.images
    .filter(({ url }) => url && fileType(url) !== "ani")
    .map((image) => {
      const size = sizes[parsed.images.indexOf(image)];
      const clamp = (n: number, max?: number) =>
        Math.max(0, max ? Math.min(max - 1, Math.round(n)) : Math.round(n));
      const source = /^url\(/i.test(image.source)
        ? `url("${image.url.replace(/"/g, "%22")}")`
        : image.source;
      // A .cur brings its own hotspot, which two zeros would throw away.
      if (image.x === undefined && fileType(image.url) === "cur") return source;
      return `${source} ${clamp(image.x ?? 0, size?.width)} ${clamp(image.y ?? 0, size?.height)}`;
    });
  return `cursor: ${[...images, parsed.keyword ?? "auto"].join(", ")};`;
}
