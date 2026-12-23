/**
 * Wrapper that unsets stale CLOUDFLARE_API_TOKEN before running wrangler deploy.
 * This avoids the "Invalid access token" error caused by a stale env var
 * overriding valid OAuth credentials from `wrangler login`.
 *
 * Usage: node scripts/wrangler-deploy.mjs [args...]
 */
import { spawnSync } from "child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

// Remove stale token so Wrangler uses OAuth from wrangler login
delete process.env.CLOUDFLARE_API_TOKEN;

const wranglerEntry = resolve(process.cwd(), "node_modules/wrangler/bin/wrangler.js");
const args = process.argv.slice(2);

if (!existsSync(wranglerEntry)) {
  console.error("Wrangler is not installed in this project. Run npm install before deploying.");
  process.exit(1);
}

console.log(`Running: node ${wranglerEntry} deploy ${args.join(" ")}`);
const result = spawnSync(process.execPath, [wranglerEntry, "deploy", ...args], {
  cwd: process.cwd(),
  env: { ...process.env },
  stdio: "inherit",
});

if (result.error) {
  console.error(`Could not start Wrangler: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
