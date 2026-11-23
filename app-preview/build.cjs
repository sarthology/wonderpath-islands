const fs = require("node:fs/promises");
const path = require("node:path");
const { createRequire } = require("node:module");

const [careerPath, outfitPath] = process.argv.slice(2);
if (!careerPath || !outfitPath) {
  throw new Error("Usage: node app-preview/build.cjs <career-hq root> <Outfit font package>");
}
const career = path.resolve(careerPath);
const outfit = path.resolve(outfitPath);
const web = path.join(career, "apps/web");
const assets = path.join(web, "public");
const preview = path.resolve(__dirname, "../public/preview");
const requireApp = createRequire(path.join(career, "package.json"));
const esbuild = requireApp("esbuild");
const postcss = requireApp("postcss");
const tailwind = requireApp("@tailwindcss/postcss");

async function copyAsset(from, to) {
  await fs.mkdir(path.dirname(to), { recursive: true });
  await fs.cp(from, to, { recursive: true });
}

async function buildLandscape() {
  await esbuild.build({
    absWorkingDir: web,
    entryPoints: [path.join(__dirname, "landscape.jsx")],
    outfile: path.join(preview, "landscape.js"),
    nodePaths: [path.join(career, "node_modules"), path.join(web, "node_modules")],
    tsconfig: path.join(web, "jsconfig.json"),
    alias: { "next/image": path.join(__dirname, "browser-image.jsx") },
    bundle: true,
    format: "esm",
    jsx: "automatic",
    minify: true,
    legalComments: "eof",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [{
      name: "relative-landscape-art",
      setup(build) {
        build.onLoad({ filter: /(?:SectorIsland|LandscapeAtmosphere)\.jsx$|sectorIslands\.js$/ }, async ({ path: file }) => {
          const source = await fs.readFile(file, "utf8");
          return {
            contents: source.replaceAll("/landscape/approved/", "./landscape/approved/")
              .replace("bg-[url('./landscape/", "bg-[url('/landscape/"),
            loader: file.endsWith(".jsx") ? "jsx" : "js",
          };
        });
      },
    }],
  });

  const bundle = path.join(preview, "landscape.js");
  const bundledSource = await fs.readFile(bundle, "utf8");
  await fs.writeFile(bundle, bundledSource.replace(/^[ \t]+$/gm, ""));

  const from = path.join(web, "src/app/globals.css");
  const globalCss = (await fs.readFile(from, "utf8")).replace(
    '@import "tailwindcss";',
    `@import "tailwindcss" source(none);
@source ${JSON.stringify(path.join(web, "src"))};
@source ${JSON.stringify(__dirname)};`
  );
  const result = await postcss([tailwind({ base: web, optimize: true })]).process(globalCss, { from });
  const fonts = [400, 500, 600, 700];
  const fontCss = fonts.map(weight => `@font-face{font-family:Outfit;src:url("./art/outfit-${weight}.woff2") format("woff2");font-weight:${weight};font-display:swap}`).join("\n");
  await Promise.all([
    fs.writeFile(path.join(preview, "landscape-base.css"), result.css.replace(/url\((["']?)\/landscape\/approved\//g, "url($1./landscape/approved/") + "\n" + fontCss + "\n:root{--font-outfit:Outfit}\n"),
    copyAsset(path.join(__dirname, "landscape.html"), path.join(preview, "landscape.html")),
    copyAsset(path.join(assets, "landscape/approved"), path.join(preview, "landscape/approved")),
    ...fonts.map(weight => copyAsset(path.join(outfit, "files", `outfit-latin-${weight}-normal.woff2`), path.join(preview, "art", `outfit-${weight}.woff2`))),
    copyAsset(path.join(outfit, "LICENSE"), path.join(preview, "art/outfit-LICENSE.txt")),
  ]);
}

async function buildGallery() {
  const from = path.join(career, "docs/progress/poppy-sky-rollout");
  const html = await fs.readFile(path.join(from, "index.html"), "utf8");
  const clientHtml = html
    .replace('const isLive = location.origin === "http://127.0.0.1:47862";\n    const publicRoot = isLive ? "http://127.0.0.1:47860/" : "../../../apps/web/public/";', 'const publicRoot = "art/";')
    .replace('const journey = "marketing/electric-orchard/design-assets/dreamscape-journey/";', 'const journey = "";')
    .replace('const telecomArt = "landscape/islands/telecommunications.webp";', 'const telecomArt = "telecommunications.webp";')
    .replace('href="/open/login" target="_blank" rel="noopener" hidden>Open demo page ↗', 'href="landscape.html">Open animated Landscape')
    .replace('    const live = document.getElementById("live");\n', '')
    .replace('      live.href = "/open/" + id;\n      live.textContent = id === "login" ? "Open demo sign-in ↗" : "Open demo page ↗";\n      live.hidden = isFixUp || !isLive || phase !== "final";\n', '')
    .replace('Poppy Sky screenshots with dummy data', 'Poppy Sky app screenshots with sample data')
    .replace('<h1 id="title">Add Job dialog</h1>', '<h1 id="title">Landscape</h1>')
    .replace('<code class="route" id="route">/jobs</code>', '<code class="route" id="route">/landscape</code>')
    .replaceAll('after/add-job-dialog-1440x900.png', 'final/landscape-1440x900.png')
    .replace('Add Job dialog, fix-up, desktop viewport', 'Landscape, desktop viewport')
    .replace('Fix-up · 1440 × 900', 'Final rollout · 1440 × 900')
    .replace('screen: screens.find(([key]) => key === id) ?? screens[0],', 'screen: screens.find(([key]) => key === id) ?? screens.find(([key]) => key === "landscape"),');
  if (/localhost|127\.0\.0\.1|\/open\/login|\bisLive\b/.test(clientHtml)) {
    throw new Error("The client gallery still references the local preview.");
  }
  await Promise.all([
    fs.writeFile(path.join(preview, "index.html"), clientHtml),
    ...["before", "after", "final"].map(phase => copyAsset(path.join(from, phase), path.join(preview, phase))),
    copyAsset(path.join(assets, "logo.png"), path.join(preview, "art/logo.png")),
    copyAsset(path.join(assets, "landscape/approved/telecommunications-small.webp"), path.join(preview, "art/telecommunications.webp")),
    ...["01-profile-v1.webp", "career-showroom-v2.webp", "03-match-v2.webp"].map(file =>
      copyAsset(path.join(assets, "marketing/electric-orchard/design-assets/dreamscape-journey", file), path.join(preview, "art", file))),
  ]);
  await copyAsset(path.join(__dirname, "screenshots"), path.join(preview, "final"));
}

async function main() {
  await fs.mkdir(preview, { recursive: true });
  await Promise.all([buildLandscape(), buildGallery()]);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
