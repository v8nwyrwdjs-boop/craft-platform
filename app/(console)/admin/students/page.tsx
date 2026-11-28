import type { Metadata } from "next";
import Link from "next/link";
import { activateEnrollment } from "@/app/actions/staff";
import { ConsoleNotice } from "@/components/console-notice";
import { ConsoleHead, ConsolePager, EnrollmentChip } from "@/components/console-parts";
import { SubmitButton } from "@/components/submit-button";
import { requireStaff, shortDate } from "@/lib/admin";
import { PAGE_SIZE, cleanQuery, consoleHref, firstParam, pageParam, pageRange } from "@/lib/admin-rules";

export const metadata: Metadata = { title: "Ученики" };

type Student = { id: string; display_name: string | null; created_at: string };

export default async function StudentsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const staff = await requireStaff({ next: "/admin/students" });
  const { supabase } = staff;
  const q = cleanQuery(query.q);
  const page = pageParam(query.page);
  const [from, to] = pageRange(page);

  let request = supabase.from("profiles").select("id,display_name,created_at").order("created_at", { ascending: false }).range(from, to);
  if (q) request = request.ilike("display_name", `%${q}%`);
  const { data, error } = await request;

  const rows = ((data ?? []) as Student[]).slice(0, PAGE_SIZE);
  const hasNext = (data ?? []).length > PAGE_SIZE;
  const ids = rows.map((row) => row.id);

  const [enrollments, projects, threads] = ids.length
    ? await Promise.all([
        supabase.from("enrollments").select("student_id,status").eq("program_slug", "craft-foundation").in("student_id", ids),
        supabase.from("student_projects").select("student_id").in("student_id", ids),
        supabase.from("chat_threads").select("id,student_id").in("student_id", ids),
      ])
    : [null, null, null];

  const statusBy = new Map<string, string>((enrollments?.data ?? []).map((row: { student_id: string; status: string }) => [row.student_id, row.status]));
  const threadBy = new Map<string, string>(threads?.error ? [] : (threads?.data ?? []).map((row: { id: string; student_id: string }) => [row.student_id, row.id]));
  const projectCount = new Map<string, number>();
  for (const row of (projects?.data ?? []) as { student_id: string }[]) projectCount.set(row.student_id, (projectCount.get(row.student_id) ?? 0) + 1);

  const isAdmin = staff.role === "admin";
  const returnTo = consoleHref("/admin/students", { q: q || undefined, page: page > 1 ? page : undefined });

  return (
    <>
      <ConsoleHead title="Ученики" lead="Аккаунты, доступ к программе и переход в чат. Адреса почты здесь не показываются." />
      <ConsoleNotice done={firstParam(query.done)} error={firstParam(query.error)} />

      <form className="f-search" role="search" action="/admin/students" method="get">
        <div className="f-field">
          <label htmlFor="students-q">Поиск по имени</label>
          <input id="students-q" name="q" type="search" defaultValue={q} maxLength={60} autoComplete="off" />
        </div>
        <button type="submit" className="f-btn f-btn--s">
          Найти
        </button>
        {q ? (
          <Link className="f-link" href="/admin/students" prefetch={false}>
            Сбросить
          </Link>
        ) : null}
      </form>

      {error ? (
        <p className="f-note" data-tone="bad" role="alert">
          Не удалось загрузить список. Обновите страницу.
        </p>
      ) : rows.length ? (
        <ul className="f-rows">
          {rows.map((student) => {
            const status = statusBy.get(student.id);
            const thread = threadBy.get(student.id);
            return (
              <li key={student.id}>
                <div>
                  <h3>{student.display_name?.trim() || "Новый участник"}</h3>
                  <p className="f-rows__meta">
                    <span>Регистрация {shortDate(student.created_at)}</span>
                    <span>Проектов: {projectCount.get(student.id) ?? 0}</span>
                    <code>{student.id}</code>
                  </p>
                </div>
                <div className="f-rows__actions">
                  {status ? <EnrollmentChip status={status} /> : <span className="f-chip">Записи нет</span>}
                  {isAdmin && status !== "active" ? (
                    <form action={activateEnrollment}>
                      <input type="hidden" name="student_id" value={student.id} />
                      <input type="hidden" name="return" value={returnTo} />
                      <SubmitButton className="f-btn f-btn--s">Открыть доступ</SubmitButton>
                    </form>
                  ) : null}
                  {thread ? (
                    <Link className="f-btn f-btn--ghost f-btn--s" href={`/messages/${thread}`} prefetch={false}>
                      Чат
                    </Link>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="f-rows__empty">{q ? "По этому имени никого не нашлось." : "Пока нет зарегистрированных учеников."}</p>
      )}
      <ConsolePager path="/admin/students" params={{ q: q || undefined }} page={page} hasNext={hasNext} />

      {isAdmin ? (
        <section className="f-console__section" aria-labelledby="students-uuid">
          <h2 id="students-uuid">Открыть доступ по идентификатору</h2>
          <form className="f-search" action={activateEnrollment}>
            <div className="f-field">
              <label htmlFor="students-uuid-input">Идентификатор ученика</label>
              <input id="students-uuid-input" name="student_id" required autoComplete="off" spellCheck={false} pattern="[0-9a-fA-F\-]{36}" inputMode="text" />
            </div>
            <input type="hidden" name="return" value="/admin/students" />
            <SubmitButton className="f-btn f-btn--s">Открыть доступ</SubmitButton>
          </form>
        </section>
      ) : null}
    </>
  );
}
