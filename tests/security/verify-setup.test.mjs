import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../../", import.meta.url));
const verify = readFileSync(root + "supabase/checks/verify-setup.sql", "utf8");
const schema = readFileSync(root + "supabase/schema.sql", "utf8");
const migrations = readdirSync(root + "supabase/migrations")
  .filter((name) => name.endsWith(".sql"))
  .sort()
  .map((name) => readFileSync(root + "supabase/migrations/" + name, "utf8"));
const everything = [schema, ...migrations].join("\n");
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Пары (таблица, политика) из блока policies проверки.
const listed = [...verify.matchAll(/\('([a-z_]+)',\s*'([^']+)'\)/g)].map(([, table, policy]) => ({ table, policy }));

test("verify-setup.sql only reads: no statement can change the database", () => {
  const bare = verify.replace(/--.*$/gm, "").replace(/'(?:[^']|'')*'/g, "''");
  assert.doesNotMatch(bare, /\b(insert|update|delete|drop|alter|create|grant|revoke|truncate|comment)\b/i);
  assert.match(bare, /^\s*with\b/i);
});

test("every table, policy, function, trigger and constraint checked by verify-setup.sql exists in the schema or migrations", () => {
  const block = verify.match(/tables\(name\) as \(\s*values([\s\S]*?)\),\s*policies/);
  assert.ok(block, "tables block");
  const tables = [...block[1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
  assert.ok(tables.length >= 9);
  for (const table of tables) assert.match(schema, new RegExp("create table if not exists public\\." + table + "\\b"), table);
  assert.ok(listed.length >= 13, "policy list");
  for (const { table, policy } of listed) {
    assert.match(everything, new RegExp('create policy "' + escape(policy) + '" on public\\.' + table + "\\b"), policy);
  }
  for (const name of ["my_chat_message_count", "touch_chat_thread"]) assert.match(everything, new RegExp("function public\\." + name));
  assert.match(everything, /create trigger on_chat_message_created/);
  for (const name of ["lesson_progress_known_curriculum", "assignment_submissions_known_curriculum"]) assert.ok(everything.includes(name), name);
});

test("every policy created by a migration is checked, so a new policy cannot be forgotten", () => {
  const checked = new Set(listed.map(({ table, policy }) => table + "|" + policy));
  for (const sql of migrations) {
    for (const [, policy, table] of sql.matchAll(/create policy "([^"]+)" on public\.([a-z_]+)/g)) {
      assert.ok(checked.has(table + "|" + policy), `policy "${policy}" on ${table} is not in supabase/checks/verify-setup.sql`);
    }
  }
});
