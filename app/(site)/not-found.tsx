import Link from "next/link";

/** Нет такого направления, продукта, урока или диалога: страница остаётся в оболочке сайта, код ответа 404 ставит Next. */
export default function SiteNotFound() {
  return (
    <section className="f-hero f-ground-paper">
      <div className="f-wrap">
        <h1 className="f-display f-h1">Такой страницы нет</h1>
        <p className="f-lead">Адрес мог измениться, или в нём опечатка. Вернитесь на главную или посмотрите направления.</p>
        <div className="f-actions">
          <Link className="f-btn" href="/">
            На главную
          </Link>
          <Link className="f-btn f-btn--ghost" href="/directions">
            Направления
          </Link>
        </div>
      </div>
    </section>
  );
}
