import fs from "fs";
import path from "path";
import type { Ground } from "@/lib/art/grounds";

export interface Post {
  slug: string;
  title: string;
  summary: string;
  /** ISO date. */
  date: string;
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
      const json = source.match(/export const meta = (\{[\s\S]*?\n\});?/)?.[1];
      if (!json) throw new Error(`${file} has no meta`);
      const words = source.replace(/```[\s\S]*?```/g, "").split(/\s+/).length;
      return {
        slug: file.replace(/\.mdx$/, ""),
        ...JSON.parse(json),
        minutes: Math.max(2, Math.round(words / 220)),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}
