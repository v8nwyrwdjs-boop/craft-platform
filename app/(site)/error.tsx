"use client";

import Link from "next/link";

/** Сбой при отрисовке страницы сайта: шапка и подвал остаются, текст ошибки не показываем, только код для обращения. */
export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="f-hero f-ground-paper">
      <div className="f-wrap">
        <h1 className="f-display f-h1">Страница не загрузилась</h1>
        <p className="f-lead">Это сбой на нашей стороне. Попробуйте ещё раз или вернитесь на главную.</p>
        {error.digest ? <p className="f-note">Код ошибки: {error.digest}</p> : null}
        <div className="f-actions">
          <button type="button" className="f-btn" onClick={reset}>
            Повторить
          </button>
          <Link className="f-btn f-btn--ghost" href="/">
            На главную
          </Link>
        </div>
      </div>
    </section>
  );
}
