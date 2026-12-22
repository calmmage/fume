/**
 * Target checks shared by the Playwright capture scripts.
 *
 * Both run Chromium with `--no-sandbox` as root and take their URL and output
 * path from argv, so unchecked they will render `file:///root/.grok/auth.json`
 * into a PNG the agent can read, and write it anywhere.
 */
import { lstatSync, realpathSync } from "node:fs";
import { basename, dirname, join, resolve, sep } from "node:path";

const LOOPBACK_HOSTNAMES = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);

/** http/https loopback only, else exit 1. `BROWSER_ALLOW_EXTERNAL_HOST=1` opts out. */
export function checkedUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    fail(`not a valid URL: ${url}`);
  }
  // Rules out file:, data:, chrome:, view-source:.
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    fail(`only http/https URLs are allowed, got ${parsed.protocol} in ${url}`);
  }
  if (!LOOPBACK_HOSTNAMES.has(parsed.hostname) && process.env.BROWSER_ALLOW_EXTERNAL_HOST !== "1") {
    fail(
      `${parsed.hostname} is not a loopback host; these scripts screenshot the ` +
        `local dev server. Set BROWSER_ALLOW_EXTERNAL_HOST=1 to override.`,
    );
  }
  return url;
}

/**
 * Absolute `target` if it is strictly inside `allowedDirs`, else exit 1. Both
 * the path as written and where its symlinks lead must be inside.
 */
export function checkedOutputPath(target, allowedDirs, label = "screenshot") {
  // Resolve first so `..` cannot slip past the prefix check.
  const abs = resolve(target);
  const required = `${label} path must be under ${allowedDirs.join(" or ")}`;
  if (!isStrictlyInside(abs, allowedDirs)) fail(`${required}, got ${abs}`);
  let real;
  let realDirs;
  try {
    real = canonicalPath(abs);
    realDirs = allowedDirs.map((dir) => canonicalPath(resolve(dir)));
  } catch (err) {
    fail(`${label} path could not be resolved (${err?.code ?? err?.message}): ${abs}`);
  }
  if (!isStrictlyInside(real, realDirs)) fail(`${required}, but ${abs} links to ${real}`);
  return abs;
}

function isStrictlyInside(path, dirs) {
  return dirs.some((dir) => path.startsWith(dir.endsWith(sep) ? dir : dir + sep));
}

/**
 * `path` with every symlink followed; a not-yet-created tail is kept as is.
 * Throws on a dangling link, because a write would go wherever it points.
 */
function canonicalPath(path) {
  try {
    return realpathSync(path);
  } catch (err) {
    if (err?.code !== "ENOENT" || lstatSync(path, { throwIfNoEntry: false })) throw err;
  }
  return join(canonicalPath(dirname(path)), basename(path));
}

function fail(message) {
  console.error(JSON.stringify({ ok: false, error: message }, null, 2));
  process.exit(1);
}
