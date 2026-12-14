import fs from "fs";
import path from "path";
import { defineConfig, type Plugin } from "vite";
import ts from "typescript";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";


const LIB_MAPTILES = path.resolve(__dirname, "../../../tgiann-phone-lib/maptiles");
const PHONE_RESOURCE = path.resolve(__dirname, "..");
/** Code shared with tgiann-phone-apps (video calls, avatars, pets...). */
const LIB_SHARED = path.resolve(__dirname, "shared");
/** Sample photos, avatars and clips of the browser mocks (shared with tgiann-phone-apps). */
const DEMO_MEDIA = path.resolve(LIB_SHARED, "demo-media");

/** Demo build: straight into the tgiann-demos site (C:/TGIANN/tgiann-demos, demo.tgiann.com/phone/). */
const DEMO_OUT = "../../../../../../../../../../../tgiann-demos/public/phone";
/** Second product page of the same demo (tgiann-phone-apps): a page that loads the phone build through <base>. */
const DEMO_APPS_PAGE = "../../../../../../../../../../../tgiann-demos/public/phone-apps";

/** Demo build: the map tiles next to the page (the game reads them from tgiann-phone-lib), and the phone-apps page. */
function demoFiles(): Plugin {
  return {
    name: "demo-files",
    apply: "build",
    closeBundle() {
      const out = path.resolve(__dirname, DEMO_OUT);
      fs.cpSync(LIB_MAPTILES, path.join(out, "maptiles"), { recursive: true });
      for (const dir of ["sounds", "emoji"]) fs.cpSync(path.join(PHONE_RESOURCE, dir), path.join(out, dir), { recursive: true });
      fs.cpSync(DEMO_MEDIA, path.join(out, "demo-media"), { recursive: true });
      fs.cpSync(path.resolve(__dirname, "src/dev/garageImages"), path.join(out, "garage-images"), { recursive: true });
      // Face tracking model of the video call effects (16 MB): the demo has no game camera and hides the effects
      fs.rmSync(path.join(out, "mediapipe"), { recursive: true, force: true });
      const page = path.resolve(__dirname, DEMO_APPS_PAGE);
      fs.rmSync(page, { recursive: true, force: true });
      fs.mkdirSync(page, { recursive: true });
      const html = fs.readFileSync(path.join(out, "index.html"), "utf8").replace("<head>", '<head>\n    <base href="../phone/" />');
      fs.writeFileSync(path.join(page, "index.html"), html);
    },
  };
}

/** Dev only: serves the map tiles of tgiann-phone-lib at /maptiles (the game loads them from cfx-nui-tgiann-phone-lib). */
function libMapTiles(): Plugin {
  return {
    name: "lib-maptiles",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/demo-media", (req, res, next) => {
        const file = path.join(DEMO_MEDIA, decodeURIComponent((req.url ?? "").split("?")[0]));
        if (!file.startsWith(DEMO_MEDIA) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return next();
        res.setHeader("Content-Type", file.endsWith(".mp4") ? "video/mp4" : "image/webp");
        fs.createReadStream(file).pipe(res);
      });
      server.middlewares.use("/maptiles", (req, res, next) => {
        const file = path.join(LIB_MAPTILES, decodeURIComponent((req.url ?? "").split("?")[0]));
        if (!file.startsWith(LIB_MAPTILES) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return next();
        res.setHeader("Content-Type", file.endsWith(".json") ? "application/json" : "image/webp");
        fs.createReadStream(file).pipe(res);
      });
    },
  };
}

/** src/dev: browser mocks and the dev panel. */
const DEV_MODULE = /[\\/]src[\\/]dev[\\/]/;

/** Game build: fetchNui reads `mockData` only in a browser, so its value is dropped before bundling, then the
 *  `@/dev` imports nothing uses anymore go too and the mock modules fall out of the bundle. */
function stripMockData(): Plugin {
  const parse = (file: string, code: string) => ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const apply = (code: string, edits: [number, number, string][]) => {
    let out = code;
    for (const [start, end, text] of [...edits].sort((x, y) => y[0] - x[0])) out = out.slice(0, start) + text + out.slice(end);
    return out;
  };
  return {
    name: "strip-mock-data",
    enforce: "pre",
    transform(code, id) {
      const file = id.split("?")[0];
      if (!/\.tsx?$/.test(file) || DEV_MODULE.test(file) || !code.includes("@/dev/")) return;
      const first = parse(file, code);
      // `__PHONE_MOCK__` and file local copies of it (`const DEV = __PHONE_MOCK__`) are false here
      const flags = new Set(["__PHONE_MOCK__"]);
      const findFlags = (node: ts.Node) => {
        if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer && ts.isIdentifier(node.initializer) && node.initializer.text === "__PHONE_MOCK__") flags.add(node.name.text);
        ts.forEachChild(node, findFlags);
      };
      findFlags(first);
      const isFlag = (node: ts.Node) => ts.isIdentifier(node) && flags.has(node.text);
      const edits: [number, number, string][] = [];
      const strip = (node: ts.Node) => {
        if (ts.isPropertyAssignment(node) && node.name.getText(first) === "mockData") edits.push([node.initializer.getStart(first), node.initializer.getEnd(), "undefined"]);
        else if (ts.isShorthandPropertyAssignment(node) && node.name.text === "mockData") edits.push([node.getStart(first), node.getEnd(), "mockData: undefined"]);
        else if (ts.isConditionalExpression(node) && isFlag(node.condition)) edits.push([node.getStart(first), node.getEnd(), `(${node.whenFalse.getText(first)})`]);
        else if (ts.isIfStatement(node) && isFlag(node.expression)) edits.push([node.getStart(first), node.getEnd(), node.elseStatement ? node.elseStatement.getText(first) : ";"]);
        else ts.forEachChild(node, strip);
      };
      strip(first);
      const stripped = apply(code, edits);
      const source = parse(file, stripped);
      const used = new Set<string>();
      const collect = (node: ts.Node) => {
        if (ts.isImportDeclaration(node)) return;
        if (ts.isIdentifier(node)) used.add(node.text);
        ts.forEachChild(node, collect);
      };
      collect(source);
      const drops: [number, number, string][] = [];
      for (const statement of source.statements) {
        if (!ts.isImportDeclaration(statement) || !(statement.moduleSpecifier as ts.StringLiteral).text.startsWith("@/dev/")) continue;
        const clause = statement.importClause;
        const names = [clause?.name?.text, ...(clause?.namedBindings ? (ts.isNamespaceImport(clause.namedBindings) ? [clause.namedBindings.name.text] : clause.namedBindings.elements.map((e) => e.name.text)) : [])].filter((n): n is string => !!n);
        if (names.length > 0 && names.every((n) => !used.has(n))) drops.push([statement.getStart(source), statement.getEnd(), ""]);
      }
      if (edits.length === 0 && drops.length === 0) return;
      return { code: apply(stripped, drops), map: null };
    },
  };
}

// Game build output (TGIANN NUI standard): fixed file names instead of content hashes, so a release only changes
// the files whose code changed. Demo builds keep hashed names (demo.tgiann.com caches assets as immutable).
const nuiNames = { entryFileNames: "assets/[name].js", chunkFileNames: "assets/[name].js", assetFileNames: "assets/[name][extname]" };
// npm packages go to vendor.js, which stays the same between releases; the script's own code is index.js
const nuiOutput = { ...nuiNames, manualChunks: (id: string) => (id.includes("node_modules") ? "vendor" : undefined) };

export default defineConfig(({ command, mode }) => ({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    libMapTiles(),
    ...(mode === "demo" ? [demoFiles()] : []),
    ...(command === "build" && mode !== "demo" ? [stripMockData()] : []),
  ],
  // Browser mock data (vite dev and the website demo); false in the game build, so the mock modules are dropped
  define: { __PHONE_MOCK__: JSON.stringify(command === "serve" || mode === "demo") },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@lib-shared": LIB_SHARED,
    },
  },
  // Web workers are bundled apart from the page: same fixed names in the game build
  worker: mode === "demo" ? undefined : { rollupOptions: { output: nuiNames } },
  base: "./",
  build: {
    emptyOutDir: true,
    outDir: mode === "demo" ? DEMO_OUT : "../build",
    chunkSizeWarningLimit: 1600,
    // Game build: src/dev keeps only what the dev panel uses
    rollupOptions:
      command === "build" && mode !== "demo"
        ? { treeshake: { moduleSideEffects: (id: string) => !DEV_MODULE.test(id) }, output: nuiOutput } : undefined,
  },
  server: {
    fs: { allow: [__dirname, LIB_SHARED] },
  },
}));
