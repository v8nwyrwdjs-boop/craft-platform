import type { Metadata } from "next";
import { reviewSubmission } from "@/app/actions/staff";
import { ConsoleNotice } from "@/components/console-notice";
import { ConsoleHead, ConsolePager, FilterLinks, SubmissionChip } from "@/components/console-parts";
import { SubmitButton } from "@/components/submit-button";
import { lessonLabel, profileNames, requireStaff, shortDate } from "@/lib/admin";
import {
  PAGE_SIZE,
  consoleHref,
  firstParam,
  isReviewDecision,
  pageParam,
  pageRange,
  pickFilter,
  reviewDecisions,
  reviewFilterLabel,
  reviewFilters,
  submissionLabel,
  submissionStatusesFor,
} from "@/lib/admin-rules";

export const metadata: Metadata = { title: "Работы" };

type Submission = { id: string; student_id: string; lesson_slug: string; response: string; status: string; submitted_at: string };
type Feedback = { id: string; submission_id: string; mentor_id: string; body: string; created_at: string };

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const staff = await requireStaff({ next: "/admin/reviews" });
  const { supabase } = staff;
  const filter = pickFilter(query.filter, reviewFilters, "open");
  const page = pageParam(query.page);
  const [from, to] = pageRange(page);
  const statuses = submissionStatusesFor(filter);

  let request = supabase
    .from("assignment_submissions")
    .select("id,student_id,lesson_slug,response,status,submitted_at")
    .order("submitted_at", { ascending: filter === "open" })
    .range(from, to);
  if (statuses) request = request.in("status", statuses);
  const { data, error } = await request;

  const rows = ((data ?? []) as Submission[]).slice(0, PAGE_SIZE);
  const hasNext = (data ?? []).length > PAGE_SIZE;
  const ids = rows.map((row) => row.id);

  const { data: feedbackData } = ids.length
    ? await supabase.from("mentor_feedback").select("id,submission_id,mentor_id,body,created_at").in("submission_id", ids).order("created_at", { ascending: true })
    : { data: [] as Feedback[] };
  const feedback = (feedbackData ?? []) as Feedback[];
  const names = await profileNames(supabase, [...rows.map((row) => row.student_id), ...feedback.map((row) => row.mentor_id)]);

  const returnTo = consoleHref("/admin/reviews", { filter, page: page > 1 ? page : undefined });

  return (
    <>
      <ConsoleHead title="Работы" lead="Ответы учеников на задания. Обратная связь сохраняется вместе со статусом работы, ученик видит её на странице этапа." />
      <ConsoleNotice done={firstParam(query.done)} error={firstParam(query.error)} />
      <FilterLinks label="Статус работ" path="/admin/reviews" param="filter" options={reviewFilters} labels={reviewFilterLabel} current={filter} />

      {error ? (
        <p className="f-note" data-tone="bad" role="alert">
          Не удалось загрузить список. Обновите страницу.
        </p>
      ) : rows.length ? (
        <div>
          {rows.map((item) => {
            const past = feedback.filter((entry) => entry.submission_id === item.id);
            return (
              <article className="f-review" key={item.id} aria-labelledby={`review-${item.id}`}>
                <div className="f-console__head">
                  <h3 id={`review-${item.id}`} className="f-review__name">
                    {names.get(item.student_id) ?? "Ученик"}
                  </h3>
                  <p className="f-rows__meta">
                    <span>{lessonLabel(item.lesson_slug)}</span>
                    <span>{shortDate(item.submitted_at)}</span>
                    <SubmissionChip status={item.status} />
                  </p>
                </div>
                <p className="f-review__text">{item.response}</p>
                {past.length ? (
                  <div className="f-review__past" role="group" aria-label="Прежняя обратная связь">
                    {past.map((entry) => (
                      <div key={entry.id}>
                        <p className="f-small f-muted">
                          {names.get(entry.mentor_id) ?? "Наставник"}, {shortDate(entry.created_at)}
                        </p>
                        <p>{entry.body}</p>
                      </div>
                    ))}
                  </div>
                ) : null}
                <form action={reviewSubmission} className="f-review__form">
                  <input type="hidden" name="submission_id" value={item.id} />
                  <input type="hidden" name="return" value={returnTo} />
                  <div className="f-field">
                    <label htmlFor={`feedback-${item.id}`}>Комментарий наставника</label>
                    <textarea id={`feedback-${item.id}`} name="feedback" minLength={2} maxLength={10000} required placeholder="Что получилось, что доработать, какой следующий шаг" />
                  </div>
                  <div className="f-review__row">
                    <div className="f-field">
                      <label htmlFor={`status-${item.id}`}>Статус работы</label>
                      <select id={`status-${item.id}`} name="status" defaultValue={isReviewDecision(item.status) ? item.status : "reviewing"}>
                        {reviewDecisions.map((value) => (
                          <option key={value} value={value}>
                            {submissionLabel[value]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <SubmitButton className="f-btn f-btn--s">Сохранить</SubmitButton>
                  </div>
                </form>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="f-rows__empty">{filter === "open" ? "Непроверенных работ нет." : "В этом списке пока пусто."}</p>
      )}
      <ConsolePager path="/admin/reviews" params={{ filter }} page={page} hasNext={hasNext} />
    </>
  );
}
