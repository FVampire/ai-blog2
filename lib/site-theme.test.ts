import assert from "node:assert/strict";
import test from "node:test";
import { runInNewContext } from "node:vm";

import { themeScript } from "./site-theme.ts";

function firstPaint(
  values: Record<string, string | undefined> | null,
  pathname = "/",
  dark = false,
) {
  const dataset: Record<string, string> = {};
  runInNewContext(themeScript, {
    document: { documentElement: { dataset } },
    location: { pathname },
    matchMedia: () => ({ matches: dark }),
    localStorage: {
      getItem(key: string) {
        if (!values) throw new Error("storage disabled");
        return values[key] ?? null;
      },
    },
  });
  return dataset;
}

test("existing light and dark preferences use the original notebook", () => {
  for (const mode of ["light", "dark"]) {
    assert.deepEqual(
      firstPaint({ "site-theme": mode }, "/", mode === "light"),
      {
        notebookMode: mode,
        theme: mode,
      },
    );
  }
});

test("each illustrated theme has a fixed mode without overwriting the notebook mode", () => {
  for (const skin of ["goblin", "dream", "cozy", "scifi"]) {
    const theme = skin === "scifi" ? "dark" : "light";
    const notebookMode = theme === "light" ? "dark" : "light";
    const values = { "site-skin": skin, "site-theme": notebookMode };
    assert.deepEqual(firstPaint(values, "/articles"), {
      skin,
      theme,
      notebookMode,
    });
    assert.deepEqual(firstPaint(values, "/admin/login"), {
      theme: notebookMode,
      notebookMode,
    });
  }
});

test("missing, blocked or invalid preferences fall back to the system appearance", () => {
  for (const values of [
    null,
    {},
    { "site-skin": "__proto__", "site-theme": "unknown" },
  ]) {
    assert.deepEqual(firstPaint(values, "/", true), {
      theme: "dark",
      notebookMode: "dark",
    });
    assert.deepEqual(firstPaint(values), {
      theme: "light",
      notebookMode: "light",
    });
  }
});
