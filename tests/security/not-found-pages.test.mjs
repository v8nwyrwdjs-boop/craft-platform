import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (path) => readFileSync(root + path, "utf8");

test("404 pages: branded, Russian, one h1 and a way back, no default English page", () => {
  for (const file of ["app/(site)/not-found.tsx", "app/global-not-found.tsx"]) {
    const source = read(file);
    assert.equal((source.match(/<h1\b/g) ?? []).length, 1, `${file}: exactly one h1`);
    assert.match(source, /Такой страницы нет/, `${file}: Russian copy`);
    assert.match(source, /href="\/"/, `${file}: link to the home page`);
    assert.doesNotMatch(source, /could not be found/i, `${file}: default English text`);
  }
});

test("unknown addresses reach the branded page: global-not-found is enabled and has its own document", () => {
  assert.match(read("next.config.mjs"), /globalNotFound:\s*true/);
  assert.ok(existsSync(root + "app/global-not-found.tsx"));
  assert.match(read("app/global-not-found.tsx"), /<html lang="ru">/);
});

test("error boundaries are client components and never show the error text, only the digest", () => {
  for (const file of ["app/(site)/error.tsx", "app/(console)/error.tsx"]) {
    const source = read(file);
    assert.match(source, /^"use client";/, `${file}: client component`);
    assert.match(source, /onClick=\{reset\}/, `${file}: retry button`);
    assert.match(source, /error\.digest/, `${file}: shows the digest`);
    assert.doesNotMatch(source, /error\.(message|stack|cause)/, `${file}: leaks error details`);
  }
});
