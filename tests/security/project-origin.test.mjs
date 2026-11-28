import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { directions, products } from "../../lib/catalog.ts";
import { legacyConcepts, legacyTypes } from "../../lib/catalog-legacy.ts";
import { isKnownOrigin } from "../../lib/project-origin.ts";

const catalogue = { directions, types: legacyTypes, products, concepts: legacyConcepts };

test("every direction, type, product and concept shown on the site can be saved", () => {
  for (const item of directions) assert.equal(isKnownOrigin("direction", item.slug, catalogue), true, item.slug);
  for (const item of legacyTypes) assert.equal(isKnownOrigin("direction", item.slug, catalogue), true, item.slug);
  for (const item of products) assert.equal(isKnownOrigin("concept", item.slug, catalogue), true, item.slug);
  for (const item of legacyConcepts) assert.equal(isKnownOrigin("concept", item.id, catalogue), true, item.id);
});

test("made-up slugs, wrong origin types and look-alikes are rejected", () => {
  const slug = legacyTypes[0].slug;
  const concept = legacyConcepts[0].id;
  for (const bad of ["", "x", "../etc/passwd", "direction-9999", ` ${slug}`, `${slug} `, slug.toUpperCase(), `${slug}\n`, "__proto__", "constructor"]) {
    assert.equal(isKnownOrigin("direction", bad, catalogue), false, JSON.stringify(bad));
  }
  for (const bad of ["", "C-9999", ` ${concept}`, concept.toLowerCase(), "__proto__"]) {
    assert.equal(isKnownOrigin("concept", bad, catalogue), false, JSON.stringify(bad));
  }
  for (const type of ["own_idea", "", "Direction", "__proto__", "direction ", "concept\n"]) {
    assert.equal(isKnownOrigin(type, slug, catalogue), false, JSON.stringify(type));
    assert.equal(isKnownOrigin(type, concept, catalogue), false, JSON.stringify(type));
  }
  assert.equal(isKnownOrigin("concept", slug, catalogue), false, "a type slug is not a concept");
});

test("saving a project from the catalogue checks the origin on the server", () => {
  const source = readFileSync(new URL("../../app/actions/projects.ts", import.meta.url), "utf8");
  assert.match(source, /isKnownOrigin\(originType, originSlug, catalogue\)/);
  assert.doesNotMatch(source, /allowedOrigins/);
});
