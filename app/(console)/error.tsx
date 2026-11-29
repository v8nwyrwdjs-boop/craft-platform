"use client";

import Link from "next/link";

/** Сбой в консоли команды: оболочка с меню заменяется этой страницей, текст ошибки не показываем, только код. */
export default function ConsoleError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="f-wrap f-console__fallback">
      <h1 className="f-console__title">Страница консоли не загрузилась</h1>
      <p className="f-console__lead">Попробуйте ещё раз. Если ошибка повторяется, проверьте, отвечает ли база данных.</p>
      {error.digest ? <p className="f-console__lead">Код ошибки: {error.digest}</p> : null}
      <div className="f-actions">
        <button type="button" className="f-btn" onClick={reset}>
          Повторить
        </button>
        <Link className="f-btn f-btn--ghost" href="/admin">
          К обзору
        </Link>
      </div>
    </main>
  );
}
