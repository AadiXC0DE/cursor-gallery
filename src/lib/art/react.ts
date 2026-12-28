import { attributes, stylesheet } from "./render";
import type { Art, ArtNode } from "./types";

export const componentName = (id: string) =>
  id.replace(/(^|-)(\w)/g, (_, __, letter: string) => letter.toUpperCase()) +
  "Cursor";

const jsxName = (name: string) => {
  if (name === "class") return "className";
  if (name === "xlink:href") return "xlinkHref";
  return name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());
};

const indent = (depth: number) => "  ".repeat(depth);

function jsx(art: Art, node: ArtNode, depth: number): string {
  const attrs = attributes(art, node).map(
    ([name, value]) =>
      `${jsxName(name)}=${/["{}\\]/.test(value) ? `{${JSON.stringify(value)}}` : `"${value}"`}`
  );
  const end = node.children.length ? ">" : " />";
  const inline = `<${[node.tag, ...attrs].join(" ")}${end}`;
  // Break long tags the way Prettier would, so the file reads like yours.
  const open =
    indent(depth).length + inline.length <= 80 || !attrs.length
      ? inline
      : `<${node.tag}\n${attrs.map((attr) => indent(depth + 1) + attr).join("\n")}\n${indent(depth)}${end.trim()}`;
  if (!node.children.length) return indent(depth) + open;
  return [
    indent(depth) + open,
    ...node.children.map((child) => jsx(art, child, depth + 1)),
    `${indent(depth)}</${node.tag}>`,
  ].join("\n");
}

/** The file the shadcn CLI copies into a project. React is its only import. */
export function reactSource(art: Art) {
  const name = componentName(art.id);
  const css = stylesheet(art);
  const [hx, hy] = art.hotspot;
  const percent = (value: number) =>
    `${Math.round((value / art.box) * 10000) / 100}%`;
  return `${
    css
      ? `const styles = \`
${css
  .split("\n")
  .map((line) => `  ${line}`)
  .join("\n")}
\`;

`
      : ""
  }/** ${art.meta.name ?? art.id}, from Cursor Gallery. MIT licensed. */
export default function ${name}({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 ${art.box} ${art.box}"
      fill="none"
      aria-hidden="true"
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        overflow: "visible",
        // The point that clicks: ${hx}, ${hy} in the drawing.
        transform: "translate(-${percent(hx)}, -${percent(hy)})",
      }}
    >
${css ? "      <style>{styles}</style>\n" : ""}${art.nodes.map((node) => jsx(art, node, 3)).join("\n")}
    </svg>
  );
}
`;
}
