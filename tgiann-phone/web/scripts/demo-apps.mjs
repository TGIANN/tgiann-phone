// The tgiann-phone-apps website demo loads this demo build: when that (private) project sits next to this repo,
// as it does for TGIANN, it is built after the phone. Elsewhere this step does nothing.
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL("../../../../../[encrypted]/tgiann-phone-apps-nonbuild/", import.meta.url));
if (existsSync(dir)) execSync("bun run build:demo", { cwd: dir, stdio: "inherit" });
