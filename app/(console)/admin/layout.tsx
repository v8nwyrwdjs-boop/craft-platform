import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { BrandMark } from "@/components/brand-mark";
import { ConsoleNav, type ConsoleNavItem } from "@/components/console-nav";
import { consoleCounts, requireStaff } from "@/lib/admin";

// Оболочка зависит от сессии и роли: её нельзя собирать заранее при сборке.
export const dynamic = "force-dynamic";

/** Оболочка консоли. Доступ проверяется и здесь, и в каждой странице и действии: оболочка при переходах между страницами не перерисовывается. */
export default async function ConsoleShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const staff = await requireStaff();
  const counts = await consoleCounts(staff);

  const items: ConsoleNavItem[] = [
    { href: "/admin", label: "Обзор" },
    { href: "/admin/requests", label: "Заявки", count: counts.requests },
    { href: "/admin/students", label: "Ученики" },
    { href: "/admin/reviews", label: "Работы", count: counts.reviews },
    { href: "/admin/projects", label: "Проекты" },
    { href: "/messages", label: "Чаты", count: counts.chats },
    { href: "/admin/guide", label: "Руководство" },
    { href: "/", label: "Сайт", aux: true },
    { href: "/dashboard", label: "Кабинет", aux: true },
  ];

  return (
    <div className="f-console">
      <a className="f-skip" href="#main">
        К содержимому
      </a>
      <header className="f-console__bar">
        <div className="f-console__bar-inner">
          <Link href="/admin" className="f-brand" aria-label="CRAFT, панель команды">
            <BrandMark size={28} />
            <span>CRAFT</span>
          </Link>
          <p className="f-console__who">
            <strong>{staff.role === "admin" ? "Администратор" : "Наставник"}</strong>
            <span>{staff.email}</span>
          </p>
          <form action={signOut} className="f-console__out">
            <button type="submit" className="f-btn f-btn--ghost f-btn--s">
              Выйти
            </button>
          </form>
        </div>
      </header>
      <div className="f-console__body">
        <ConsoleNav items={items} />
        <main id="main" tabIndex={-1} className="f-console__main">
          {children}
        </main>
      </div>
    </div>
  );
}
