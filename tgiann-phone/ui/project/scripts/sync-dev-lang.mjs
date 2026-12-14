// Rebuilds src/lib/devLang.ts (browser preview + website demo language) from the phone's languages/en.lua UI_ keys,
// so the demo never shows a [KEY] the game has a text for.
import { readFileSync, writeFileSync } from "node:fs";

const EN = new URL("../../../languages/en.lua", import.meta.url);
const OUT = new URL("../src/lib/devLang.ts", import.meta.url);

const lua = readFileSync(EN, "utf8");
const entries = [];
for (const m of lua.matchAll(/^\s*(UI_[A-Z0-9_]+)\s*=\s*"((?:[^"\\]|\\.)*)",/gm)) {
  const value = JSON.parse(`"${m[2].replace(/\\'/g, "'")}"`);
  entries.push(`  ${m[1]}: ${JSON.stringify(value)},`);
}
const body = `/** Dev-mode language seed, generated from languages/en.lua (npm run lang:dev). Dead code in production builds. */
export const DEV_LANG_EN: Record<string, string> = {
${entries.join("\n")}
};
`;
writeFileSync(OUT, body);
console.log(`devLang.ts: ${entries.length} keys`);
