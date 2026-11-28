import Link from "next/link";
import { setEnrollmentStatus } from "@/app/actions/staff";
import { SubmitButton } from "@/components/submit-button";
import { programTitle, shortDate } from "@/lib/admin";
import {
  consoleHref,
  enrollmentLabel,
  isEnrollmentStatus,
  nextEnrollmentStatuses,
  submissionLabel,
  transitionLabel,
  type EnrollmentStatus,
  type SubmissionStatus,
} from "@/lib/admin-rules";

export function ConsoleHead({ title, lead }: { title: string; lead?: string }) {
  return (
    <header className="f-console__head">
      <h1 className="f-console__title">{title}</h1>
      {lead ? <p className="f-console__lead">{lead}</p> : null}
    </header>
  );
}

/** Переключатель списка: обычные ссылки, состояние живёт в адресе страницы. */
export function FilterLinks<T extends string>({
  label,
  path,
  param,
  options,
  labels,
  current,
}: {
  label: string;
  path: string;
  param: string;
  options: readonly T[];
  labels: Record<T, string>;
  current: T;
}) {
  return (
    <nav className="f-filter" aria-label={label}>
      {options.map((value) => (
        <Link key={value} href={consoleHref(path, { [param]: value })} prefetch={false} aria-current={value === current ? "true" : undefined}>
          {labels[value]}
        </Link>
      ))}
    </nav>
  );
}

export function ConsolePager({ path, params, page, hasNext }: { path: string; params: Record<string, string | undefined>; page: number; hasNext: boolean }) {
  if (page === 1 && !hasNext) return null;
  const href = (target: number) => consoleHref(path, { ...params, page: target > 1 ? target : undefined });
  return (
    <nav className="f-pager" aria-label="Страницы списка">
      {page > 1 ? (
        <Link className="f-link" href={href(page - 1)} prefetch={false}>
          Назад
        </Link>
      ) : (
        <span />
      )}
      <span className="f-muted">Страница {page}</span>
      {hasNext ? (
        <Link className="f-link" href={href(page + 1)} prefetch={false}>
          Дальше
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

export function EnrollmentChip({ status }: { status: string }) {
  const known = isEnrollmentStatus(status);
  return (
    <span className="f-chip" data-s={status === "pending" ? "open" : status === "active" ? "good" : undefined}>
      {known ? enrollmentLabel[status] : status}
    </span>
  );
}

export function SubmissionChip({ status }: { status: string }) {
  const label = (submissionLabel as Record<string, string>)[status] ?? status;
  return (
    <span className="f-chip" data-s={status === "submitted" || status === "reviewing" ? "open" : status === "accepted" ? "good" : undefined}>
      {label}
    </span>
  );
}

export type RequestItem = { id: string; student_id: string; program_slug: string; status: string; enrolled_at: string };

/** Строка заявки. Кнопки решения видит только администратор; сервер проверяет переход и роль ещё раз. */
export function RequestRow({ item, name, canDecide, returnTo }: { item: RequestItem; name: string; canDecide: boolean; returnTo: string }) {
  const status: EnrollmentStatus | null = isEnrollmentStatus(item.status) ? item.status : null;
  return (
    <li>
      <div>
        <h3>{name}</h3>
        <p className="f-rows__meta">
          <span>{programTitle(item.program_slug)}</span>
          <span>{shortDate(item.enrolled_at)}</span>
        </p>
      </div>
      <div className="f-rows__actions">
        <EnrollmentChip status={item.status} />
        {canDecide && status
          ? nextEnrollmentStatuses(status).map((to, index) => (
              <form key={to} action={setEnrollmentStatus}>
                <input type="hidden" name="enrollment_id" value={item.id} />
                <input type="hidden" name="status" value={to} />
                <input type="hidden" name="return" value={returnTo} />
                <SubmitButton className={status === "pending" && index === 0 ? "f-btn f-btn--s" : "f-btn f-btn--ghost f-btn--s"}>{transitionLabel(status, to)}</SubmitButton>
              </form>
            ))
          : null}
      </div>
    </li>
  );
}
