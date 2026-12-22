import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_PARAMS, loadParams, loadPreset, saveParams } from "../src/game/params.ts";

test("saving Lab settings and initializing a kept preset preserve tuned defaults", (t) => {
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const values = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    },
  });
  t.after(() => {
    if (originalStorage) Object.defineProperty(globalThis, "localStorage", originalStorage);
    else delete globalThis.localStorage;
  });

  assert.deepEqual(loadPreset(), DEFAULT_PARAMS);
  assert.deepEqual(loadPreset(), DEFAULT_PARAMS, "reloading the preset preserves the baseline");

  const adjusted = { ...DEFAULT_PARAMS, vorticity: 20 };
  saveParams(adjusted);
  assert.deepEqual(loadParams(), adjusted, "saving one slider preserves untouched defaults");
});
