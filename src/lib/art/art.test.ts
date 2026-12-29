import fs from "fs";
import path from "path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { COLLECTIONS } from "@/content/collections";
import { PLATFORMS } from "@/content/platforms";
import { TAGS } from "@/content/tags";
import { PILE, WALL } from "@/lib/featured";
import { getPosts } from "@/lib/journal";
import { GROUNDS } from "./grounds";
import { htmlSource } from "./html";
import { getCursors, getPacks } from "./load";
import { parseArt, parseSprite } from "./parse";
import { poseAt } from "./pose";
import { componentName, reactSource } from "./react";
import {
  frames,
  motions,
  stillMarkup,
  stylesheet,
  svgFile,
  walk,
} from "./render";
import { ROLE_IDS } from "./roles";
import type { Art, ArtNode } from "./types";
import { ani, cur } from "./windows";

const cursors = getCursors();
const packs = getPacks();
const drawings: [string, Art][] = [
  ...cursors.map((art) => [art.id, art] as [string, Art]),
  ...packs.flatMap((pack) =>
    Object.values(pack.roles).map((art) => [art.id, art] as [string, Art])
  ),
];

describe("the collection", () => {
  it.each(cursors.map((cursor) => [cursor.id, cursor] as const))(
    "%s has what its page needs",
    (id, cursor) => {
      expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(cursor.name).toBeTruthy();
      expect(cursor.about.length).toBeGreaterThan(10);
      expect(cursor.about.length).toBeLessThanOrEqual(90);
      expect(cursor.about).not.toMatch(/\.$/);
      expect(cursor.tags.length).toBeGreaterThan(0);
      expect(Object.keys(GROUNDS)).toContain(cursor.ground);
      expect(cursor.added).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  );

  it.each(packs.map((pack) => [pack.id, pack] as const))(
    "%s draws every role and its colours are real",
    (_, pack) => {
      expect(Object.keys(pack.roles).sort()).toEqual([...ROLE_IDS].sort());
      expect(Object.keys(GROUNDS)).toContain(pack.ground);
      const all = JSON.stringify(pack.roles);
      for (const color of Object.values(pack.colors)) {
        expect(color).toMatch(/^#[0-9a-f]{6}$/);
        expect(all).toContain(color);
      }
    }
  );

  it("has a page for every tag it uses", () => {
    const used = new Set(cursors.flatMap(({ tags }) => tags));
    expect([...used].filter((tag) => !(tag in TAGS))).toEqual([]);
    expect(Object.keys(TAGS).filter((tag) => !used.has(tag))).toEqual([]);
  });

  it("only points at drawings that exist", () => {
    const ids = [
      ...cursors.map(({ id }) => id),
      ...packs.flatMap(({ id, roles }) =>
        Object.keys(roles).map((role) => `${id}~${role}`)
      ),
    ];
    expect([...WALL, ...PILE].filter((id) => !ids.includes(id))).toEqual([]);
    for (const { id, cursors: set } of COLLECTIONS)
      expect(
        set.filter((name) => !ids.includes(name)),
        id
      ).toEqual([]);
    for (const { id, art } of PLATFORMS)
      expect(
        art.filter((name) => !ids.includes(name)),
        id
      ).toEqual([]);
    for (const post of getPosts())
      expect(
        post.cover.filter((id) => !ids.includes(id)),
        post.slug
      ).toEqual([]);
  });
});

describe("every drawing", () => {
  it.each(drawings)("%s follows the format", (_, art) => {
    const tags = new Set<string>();
    walk(art.nodes, (node) => {
      tags.add(node.tag);
      // CSS would throw the attribute away as soon as the element moved.
      if (node.motion) expect(node.attrs.transform).toBeUndefined();
      const { loop } = node.motion ?? {};
      if (loop?.times)
        for (const values of Object.values(loop.values))
          // A track that never changes can be written short.
          if (new Set(values).size > 1)
            expect(values).toHaveLength(loop.times.length);
    });
    for (const tag of ["text", "image", "style", "script", "filter"])
      expect(tags).not.toContain(tag);
    for (const value of art.hotspot) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(art.box);
    }
    expect(stylesheet(art) + stillMarkup(art)).not.toMatch(/NaN|undefined/);
  });

  it.each(drawings)("%s fits in its files while idling", async (_, art) => {
    const scale = 3;
    const room = 8;
    const side = (art.box + room * 2) * scale;
    const allowed = art.bleed + 0.8;
    for (const inner of frames(art, { fps: 5, max: 10 }).inner) {
      const pixels = await sharp(
        Buffer.from(
          `<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}" viewBox="${-room} ${-room} ${art.box + room * 2} ${art.box + room * 2}" fill="none">${inner}</svg>`
        )
      )
        .ensureAlpha()
        .raw()
        .toBuffer();
      let outside = 0;
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] < 80) continue;
        const x = (((i - 3) / 4) % side) / scale - room;
        const y = Math.floor((i - 3) / 4 / side) / scale - room;
        outside = Math.max(outside, -x, -y, x - art.box, y - art.box);
      }
      expect(outside).toBeLessThanOrEqual(allowed);
    }
  });

  it.each(drawings)("%s renders something", async (_, art) => {
    const { channels } = await sharp(
      Buffer.from(svgFile(art, { size: 32 }))
    ).stats();
    expect(channels[3].mean).toBeGreaterThan(4);
  });
});

describe("generated code", () => {
  it.each(cursors.map((cursor) => [cursor.id, cursor] as const))(
    "%s compiles to a working React component",
    (id, cursor) => {
      const { outputText, diagnostics } = ts.transpileModule(
        reactSource(cursor),
        {
          reportDiagnostics: true,
          compilerOptions: {
            jsx: ts.JsxEmit.React,
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
          },
        }
      );
      expect(diagnostics).toEqual([]);
      const exports: Record<string, () => null> = {};
      new Function("exports", "React", outputText)(exports, { createElement });
      const html = renderToStaticMarkup(createElement(exports.default));
      expect(html).toContain("<svg");
      expect(outputText).toContain(componentName(id));
      // Same shapes in React as in the HTML snippet.
      const shapes = /<(path|circle|ellipse|rect|line|polygon|polyline)\b/g;
      expect(html.match(shapes)?.length).toBe(
        htmlSource(cursor).match(shapes)?.length
      );
    }
  );
});

describe("the house style", () => {
  it.each(cursors.map((cursor) => [cursor.id, cursor] as const))(
    "%s reacts to a press",
    (_, cursor) => {
      expect(motions(cursor).some(({ press }) => press)).toBe(true);
    }
  );

  it.each(cursors.map((cursor) => [cursor.id, cursor] as const))(
    "%s is flat",
    (_, cursor) => {
      const tags = (nodes: ArtNode[]): string[] =>
        nodes.flatMap((node) => [node.tag, ...tags(node.children)]);
      expect(
        tags(cursor.nodes).filter((tag) => /gradient|^filter$/i.test(tag))
      ).toEqual([]);
    }
  );
});

describe("motion", () => {
  it("moves through frames and holds steps", () => {
    const { nodes } = parseArt(
      "x",
      '<svg viewBox="0 0 10 10"><g data-loop="x: 0 10 0" data-ease="linear"/><g data-loop="opacity: 1 0 1" data-ease="step"/></svg>'
    );
    expect(poseAt(nodes[0].motion!, 0.25).x).toBeCloseTo(5);
    expect(poseAt(nodes[0].motion!, 0.5).x).toBeCloseTo(10);
    expect(poseAt(nodes[1].motion!, 0.49).opacity).toBe(1);
    expect(poseAt(nodes[1].motion!, 0.51).opacity).toBe(0);
  });

  it("shows one sprite frame at a time", () => {
    const art = parseSprite("s", "a: #000\nfps: 2\n---\na.\n---\n.a\n");
    const at = (progress: number) =>
      motions(art).map((motion) => poseAt(motion, progress).opacity);
    expect(at(0)).toEqual([1, 0]);
    expect(at(0.6)).toEqual([0, 1]);
  });
});

describe("Windows files", () => {
  const bitmap = { size: 32, data: new Uint8Array(4096), hotspot: [4, 3] };
  it("writes a cursor header with the hotspot", () => {
    const file = cur([bitmap as never]);
    const view = new DataView(file.buffer);
    expect(view.getUint16(2, true)).toBe(2);
    expect([view.getUint16(10, true), view.getUint16(12, true)]).toEqual([
      4, 3,
    ]);
    expect(view.getUint32(14, true) + view.getUint32(18, true)).toBe(
      file.length
    );
  });
  it("wraps frames in a RIFF of the right length", () => {
    const file = ani([[bitmap as never], [bitmap as never]], 15);
    expect(new TextDecoder().decode(file.slice(0, 12))).toMatch(
      /^RIFF[^]{4}ACON/
    );
    expect(new DataView(file.buffer).getUint32(4, true)).toBe(file.length - 8);
  });
  it("fits every loop into one cycle", () => {
    const { inner } = frames(cursors.find(({ id }) => id === "penguin")!);
    expect(inner.length).toBeGreaterThan(8);
    expect(new Set(inner).size).toBeGreaterThan(4);
  });
});

describe("effects", () => {
  it("each have a file that exports the function", async () => {
    const { EFFECTS } = await import("@/registry/effects");
    const folder = path.join(process.cwd(), "src", "registry", "effects");
    for (const effect of EFFECTS) {
      const source = fs.readFileSync(
        path.join(folder, `${effect.id}.ts`),
        "utf-8"
      );
      expect(source, effect.id).toContain(`export function ${effect.fn}(`);
      expect(source.match(/from "([^"]+)"/g), effect.id).toEqual([
        'from "./stage"',
      ]);
      for (const { key } of effect.options)
        expect(source, `${effect.id} ${key}`).toMatch(
          new RegExp(`\\b${key}\\b`)
        );
    }
  });
});
