// Собирает supabase/setup-all.sql: схема, все миграции по порядку, затем проверка настройки.
// Файл нужен владельцу, чтобы настроить базу одной вставкой в SQL Editor с телефона.
// Запуск после любого изменения schema.sql, миграций или проверки: node scripts/build-setup-sql.mjs
// Тест tests/security/setup-bundle.test.mjs не даёт файлу разойтись с источниками.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(root + path, "utf8").replace(/\s+$/, "");

export function buildSetupSql() {
  const migrations = readdirSync(root + "supabase/migrations")
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .map((name) => "supabase/migrations/" + name);
  const parts = ["supabase/schema.sql", ...migrations, "supabase/checks/verify-setup.sql"];
  const header = [
    "-- CRAFT: полная настройка базы Supabase одним запуском: схема, все миграции, затем проверка.",
    "-- Каждая часть безопасно запускается повторно. Файл собран скриптом scripts/build-setup-sql.mjs, руками его не правят.",
    "-- В конце таблица: у каждой строки должно быть ok. Строка про роль admin станет ok после выдачи роли.",
    "",
  ].join("\n");
  return header + "\n" + parts.map((path) => `-- ===== ${path} =====\n${read(path)}\n`).join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(root + "supabase/setup-all.sql", buildSetupSql());
  console.log("supabase/setup-all.sql обновлён");
}
