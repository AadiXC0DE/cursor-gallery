import fs from "fs";
import path from "path";
import { build } from "esbuild";
import { EFFECTS, type EffectMeta } from "@/registry/effects";

const FOLDER = path.join(process.cwd(), "src", "registry", "effects");

export const getEffect = (id: string) =>
  EFFECTS.find((effect) => effect.id === id);

export const effectSource = (id: string) =>
  fs.readFileSync(path.join(FOLDER, `${id}.ts`), "utf-8");

/** The effect and its stage as one dependency-free module script. */
export async function effectHtml(effect: EffectMeta) {
  const { outputFiles } = await build({
    stdin: {
      contents: `import { ${effect.fn} } from "./${effect.id}";\n${effect.fn}();`,
      resolveDir: FOLDER,
      loader: "ts",
    },
    bundle: true,
    write: false,
    format: "esm",
    target: "es2022",
  });
  const code = outputFiles[0].text
    .replace(/^\/\/ .*\.ts$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return `<!-- ${effect.name}, from Cursor Gallery. MIT licensed. -->
<!-- Options go in the last line: ${effect.fn}({ … }) -->
<script type="module">
${code.replace(/^(?=.)/gm, "  ")}
</script>
`;
}
