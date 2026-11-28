import type { Metadata } from "next";
import Link from "next/link";
import { ConsoleNotice } from "@/components/console-notice";
import { ConsoleHead, RequestRow, SubmissionChip, type RequestItem } from "@/components/console-parts";
import { consoleCounts, lessonLabel, profileNames, requireStaff, shortDate } from "@/lib/admin";
import { firstParam } from "@/lib/admin-rules";

export const metadata: Metadata = { title: "Обзор" };

type Waiting = { id: string; student_id: string; lesson_slug: string; status: string; submitted_at: string };

export default async function OverviewPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const staff = await requireStaff();
  const { supabase } = staff;
  const counts = await consoleCounts(staff);

  const [students, active, projects, pending, waiting] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("enrollments").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("student_projects").select("id", { count: "exact", head: true }),
    supabase.from("enrollments").select("id,student_id,program_slug,status,enrolled_at").eq("status", "pending").order("enrolled_at", { ascending: true }).limit(5),
    supabase.from("assignment_submissions").select("id,student_id,lesson_slug,status,submitted_at").in("status", ["submitted", "reviewing"]).order("submitted_at", { ascending: true }).limit(5),
  ]);

  const requests = (pending.data ?? []) as RequestItem[];
  const submissions = (waiting.data ?? []) as Waiting[];
  const names = await profileNames(supabase, [...requests.map((item) => item.student_id), ...submissions.map((item) => item.student_id)]);
  const isAdmin = staff.role === "admin";

  return (
    <>
      <ConsoleHead title="Обзор" lead="Заявки, работы и чаты, которые ждут ответа команды." />
      <ConsoleNotice done={firstParam(query.done)} error={firstParam(query.error)} />

      <div className="f-stats">
        <Link href="/admin/requests?status=pending" prefetch={false}>
          <strong data-hot={counts.requests ? "" : undefined}>{counts.requests}</strong>
          <span>Заявки ждут решения</span>
        </Link>
        <Link href="/admin/reviews?filter=open" prefetch={false}>
          <strong data-hot={counts.reviews ? "" : undefined}>{counts.reviews}</strong>
          <span>Работы ждут проверки</span>
        </Link>
        {counts.chats === null ? null : (
          <Link href="/messages" prefetch={false}>
            <strong data-hot={counts.chats ? "" : undefined}>{counts.chats}</strong>
            <span>Чаты ждут ответа</span>
          </Link>
        )}
        <Link href="/admin/students" prefetch={false}>
          <strong>{students.count ?? 0}</strong>
          <span>Ученики</span>
        </Link>
        <Link href="/admin/requests?status=active" prefetch={false}>
          <strong>{active.count ?? 0}</strong>
          <span>Доступ открыт</span>
        </Link>
        <Link href="/admin/projects" prefetch={false}>
          <strong>{projects.count ?? 0}</strong>
          <span>Проекты учеников</span>
        </Link>
      </div>

      {counts.chats === null ? (
        <p className="f-note" data-tone="warn">
          Чаты не работают: в базе нет таблиц чата, миграция 202611280001 ещё не применена. Подробности в{" "}
          <Link className="f-link" href="/admin/guide">
            руководстве
          </Link>
          .
        </p>
      ) : null}

      <div className="f-console__split">
        <section className="f-console__section" aria-labelledby="ov-requests">
          <h2 id="ov-requests">Заявки ждут решения</h2>
          {requests.length ? (
            <ul className="f-rows">
              {requests.map((item) => (
                <RequestRow key={item.id} item={item} name={names.get(item.student_id) ?? "Участник"} canDecide={isAdmin} returnTo="/admin" />
              ))}
            </ul>
          ) : (
            <p className="f-rows__empty">Новых заявок нет.</p>
          )}
          <Link className="f-link" href="/admin/requests">
            Все заявки
          </Link>
        </section>

        <section className="f-console__section" aria-labelledby="ov-reviews">
          <h2 id="ov-reviews">Работы ждут проверки</h2>
          {submissions.length ? (
            <ul className="f-rows">
              {submissions.map((item) => (
                <li key={item.id}>
                  <div>
                    <h3>{names.get(item.student_id) ?? "Ученик"}</h3>
                    <p className="f-rows__meta">
                      <span>{lessonLabel(item.lesson_slug)}</span>
                      <span>{shortDate(item.submitted_at)}</span>
                    </p>
                  </div>
                  <div className="f-rows__actions">
                    <SubmissionChip status={item.status} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="f-rows__empty">Непроверенных работ нет.</p>
          )}
          <Link className="f-link" href="/admin/reviews">
            Проверить работы
          </Link>
        </section>
      </div>
    </>
  );
}
