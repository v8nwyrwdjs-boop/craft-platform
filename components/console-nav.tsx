"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type ConsoleNavItem = { href: string; label: string; count?: number | null; aux?: boolean };

/** Разделы панели. Число рядом с названием показывает, сколько записей ждёт действия. */
export function ConsoleNav({ items }: { items: ConsoleNavItem[] }) {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));

  return (
    <nav className="f-console__nav" aria-label="Разделы панели">
      <ul>
        {items.map((item) => (
          <li key={item.href} data-aux={item.aux ? "" : undefined}>
            <Link href={item.href} prefetch={false} aria-current={isActive(item.href) ? "page" : undefined}>
              {item.label}
              {item.count ? <span className="f-console__count">{item.count}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
