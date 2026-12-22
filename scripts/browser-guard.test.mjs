import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

const GUARD_URL = new URL("./browser-guard.mjs", import.meta.url).href;
const SCRIPT = `
  const [guard, target, dir] = process.argv.slice(1);
  const { checkedOutputPath } = await import(guard);
  process.stdout.write(checkedOutputPath(target, [dir]));
`;

const root = mkdtempSync(join(tmpdir(), "browser-guard-"));
const allowed = join(root, "allowed");
const outside = join(root, "outside");
mkdirSync(join(allowed, "shots"), { recursive: true });
mkdirSync(outside);
writeFileSync(join(outside, "existing.png"), "");
symlinkSync(outside, join(allowed, "dir-out"));
symlinkSync(join(outside, "existing.png"), join(allowed, "file-out.png"));
symlinkSync(join(outside, "missing.png"), join(allowed, "dangling.png"));
symlinkSync(join(allowed, "loop.png"), join(allowed, "loop.png"));
symlinkSync(join(allowed, "shots"), join(allowed, "dir-in"));
symlinkSync(allowed, join(root, "allowed-alias"));
after(() => rmSync(root, { recursive: true, force: true }));

// The guard exits the process on refusal, so each check runs in a child.
function check(target, dir = allowed) {
  return spawnSync(process.execPath, ["--input-type=module", "-e", SCRIPT, GUARD_URL, target, dir], {
    encoding: "utf8",
  });
}

function assertAccepted(target, dir) {
  const result = check(target, dir);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, target);
}

function assertRefused(target) {
  const result = check(target);
  assert.equal(result.status, 1, `expected refusal of ${target}`);
  assert.equal(JSON.parse(result.stderr).ok, false);
}

test("checkedOutputPath accepts paths inside, including not-yet-created ones", () => {
  assertAccepted(join(allowed, "shots", "a.png"));
  assertAccepted(join(allowed, "new", "nested", "a.png"));
  assertAccepted(join(allowed, "dir-in", "a.png"));
});

test("checkedOutputPath accepts an allowed directory that is itself a symlink", () => {
  const alias = join(root, "allowed-alias");
  assertAccepted(join(alias, "shots", "a.png"), alias);
});

test("checkedOutputPath refuses lexical escapes and the directory itself", () => {
  assertRefused(join(outside, "a.png"));
  assertRefused(`${allowed}/../outside/a.png`);
  assertRefused(allowed);
});

test("checkedOutputPath refuses symlinks that lead outside", () => {
  assertRefused(join(allowed, "dir-out", "a.png"));
  assertRefused(join(allowed, "dir-out", "new", "a.png"));
  assertRefused(join(allowed, "file-out.png"));
});

test("checkedOutputPath refuses symlinks it cannot resolve", () => {
  assertRefused(join(allowed, "dangling.png"));
  assertRefused(join(allowed, "loop.png"));
});
