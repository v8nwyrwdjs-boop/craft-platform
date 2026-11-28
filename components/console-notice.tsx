import { consoleNotices } from "@/lib/admin-rules";

/** Итог действия из адреса страницы: done или error. Тексты берутся из таблицы, произвольный текст из адреса не выводится. */
export function ConsoleNotice({ done, error }: { done?: string; error?: string }) {
  if (error) {
    return (
      <p className="f-note" data-tone="bad" role="alert">
        {consoleNotices.error[error] ?? consoleNotices.error.default}
      </p>
    );
  }
  if (done && consoleNotices.done[done]) {
    return (
      <p className="f-note" data-tone="good" role="status">
        {consoleNotices.done[done]}
      </p>
    );
  }
  return null;
}
