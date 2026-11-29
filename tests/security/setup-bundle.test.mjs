import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { buildSetupSql } from "../../scripts/build-setup-sql.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));

test("supabase/setup-all.sql is exactly what scripts/build-setup-sql.mjs builds from the schema, migrations and check", () => {
  const bundle = readFileSync(root + "supabase/setup-all.sql", "utf8");
  assert.equal(bundle, buildSetupSql(), "run: node scripts/build-setup-sql.mjs");
});

test("the bundle runs the schema first, migrations in name order, the read-only check last", () => {
  const bundle = readFileSync(root + "supabase/setup-all.sql", "utf8");
  const order = [...bundle.matchAll(/^-- ===== (.+) =====$/gm)].map((m) => m[1]);
  assert.equal(order[0], "supabase/schema.sql");
  assert.equal(order.at(-1), "supabase/checks/verify-setup.sql");
  const migrations = order.slice(1, -1);
  assert.ok(migrations.length >= 5);
  assert.deepEqual(migrations, [...migrations].sort());
});
