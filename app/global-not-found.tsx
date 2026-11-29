import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import "./v2.css";

export const metadata: Metadata = { title: "Страница не найдена", robots: { index: false, follow: false } };

/** Неизвестный адрес: у сайта и консоли разные корневые макеты, поэтому страница 404 для всего приложения самостоятельная. */
export default function GlobalNotFound() {
  return (
    <html lang="ru">
      <body>
        <main id="main" tabIndex={-1}>
          <section className="f-hero f-ground-paper">
            <div className="f-wrap">
              <Link href="/" className="f-brand" aria-label="CRAFT, на главную">
                <BrandMark size={32} />
                <span>CRAFT</span>
              </Link>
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
        </main>
      </body>
    </html>
  );
}
