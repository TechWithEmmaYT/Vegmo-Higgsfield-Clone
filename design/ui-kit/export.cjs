// Run from the repository root with esbuild available on NODE_PATH.
/* eslint-disable @typescript-eslint/no-require-imports -- Node's CJS resolver honors NODE_PATH for a temporary bundler. */
const { build } = require("esbuild");
const { compile } = require("@tailwindcss/node");
const fs = require("node:fs");
const path = require("node:path");
const read = (file) => fs.readFileSync(file, "utf8");
const data = (file, mime) =>
  "data:" + mime + ";base64," + fs.readFileSync(file).toString("base64");

async function exportKit() {
  const result = await build({
    entryPoints: ["design/ui-kit/preview.tsx"],
    bundle: true,
    write: false,
    minify: true,
    metafile: true,
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const compiler = await compile(read("app/globals.css"), {
    base: path.resolve("app"),
    onDependency: () => {},
  });
  const strings = Object.keys(result.metafile.inputs)
    .filter((file) => file.endsWith(".tsx"))
    .map(read)
    .join(" ");
  const candidates = [...new Set(strings.split(/[\s"'`]+/))];
  const css = compiler.build(candidates);
  const js = result.outputFiles[0].text
    .replace(/<\/script/gi, "<\\/script")
    .replace(/"(orbit|ronin|surf)\.webp"/g, (_, id) =>
      JSON.stringify(data("public/media/" + id + ".webp", "image/webp")),
    );
  const font = data(
    "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
    "font/woff2",
  );
  const licenses = [
    "@fontsource-variable/inter",
    "lucide-react",
    "react",
    "react-dom",
    "@base-ui/react",
  ]
    .map((pkg) => read("node_modules/" + pkg + "/LICENSE"))
    .join("\n")
    .replaceAll("--", "—");
  fs.writeFileSync(
    path.join(__dirname, "index.html"),
    `<!doctype html>
<html lang="en" class="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Vegmo · UI Kit</title><style>@font-face{font-family:"Inter Variable";font-weight:100 900;font-display:swap;src:url(${font}) format("woff2")}
${css}
${read("design/ui-kit/preview.css")}</style></head><body><div id="kit"></div>
<script>${js}</script></body></html>
<!-- ${licenses} -->`,
  );
}
exportKit().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
