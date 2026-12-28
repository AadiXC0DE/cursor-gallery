import fs from "fs";
import path from "path";
import type { Ground } from "@/lib/art/grounds";

export interface Post {
  slug: string;
  title: string;
  summary: string;
  /** ISO date. */
  date: string;
  /** Breaks ties between posts from the same day. */
  order?: number;
  /** Cursors shown on the cover. */
  cover: string[];
  ground: Ground;
  minutes: number;
}

const FOLDER = path.join(process.cwd(), "src", "content", "journal");

/** Posts are .mdx files that start with `export const meta = { … }`. */
export function getPosts(): Post[] {
  if (!fs.existsSync(FOLDER)) return [];
  return fs
    .readdirSync(FOLDER)
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => {
      const source = fs.readFileSync(path.join(FOLDER, file), "utf-8");
      const meta = source.match(/export const meta = (\{[\s\S]*?\n\});?/)?.[1];
      if (!meta) throw new Error(`${file} has no meta`);
      const words = source.replace(/```[\s\S]*?```/g, "").split(/\s+/).length;
      return {
        slug: file.replace(/\.mdx$/, ""),
        // Our own files, read at build time, so evaluating them is safe.
        ...new Function(`return ${meta}`)(),
        minutes: Math.max(2, Math.round(words / 220)),
      };
    })
    .sort(
      (a, b) => b.date.localeCompare(a.date) || (a.order ?? 0) - (b.order ?? 0)
    );
}
