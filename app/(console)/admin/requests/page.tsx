import type { Metadata } from "next";
import { ConsoleNotice } from "@/components/console-notice";
import { ConsoleHead, ConsolePager, FilterLinks, RequestRow, type RequestItem } from "@/components/console-parts";
import { profileNames, requireStaff } from "@/lib/admin";
import { PAGE_SIZE, consoleHref, firstParam, pageParam, pageRange, pickFilter, requestFilterLabel, requestFilters } from "@/lib/admin-rules";

export const metadata: Metadata = { title: "Заявки" };

export default async function RequestsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const staff = await requireStaff({ next: "/admin/requests" });
  const filter = pickFilter(query.status, requestFilters, "pending");
  const page = pageParam(query.page);
  const [from, to] = pageRange(page);

  let request = staff.supabase.from("enrollments").select("id,student_id,program_slug,status,enrolled_at").order("enrolled_at", { ascending: filter === "pending" }).range(from, to);
  if (filter !== "all") request = request.eq("status", filter);
  const { data, error } = await request;

  const rows = ((data ?? []) as RequestItem[]).slice(0, PAGE_SIZE);
  const hasNext = (data ?? []).length > PAGE_SIZE;
  const names = await profileNames(staff.supabase, rows.map((item) => item.student_id));
  const returnTo = consoleHref("/admin/requests", { status: filter, page: page > 1 ? page : undefined });

  return (
    <>
      <ConsoleHead
        title="Заявки"
        lead={staff.role === "admin" ? "Решение по заявке открывает или закрывает ученику доступ к программе." : "Заявки и доступы учеников. Решения принимает администратор."}
      />
      <ConsoleNotice done={firstParam(query.done)} error={firstParam(query.error)} />
      <FilterLinks label="Статус заявок" path="/admin/requests" param="status" options={requestFilters} labels={requestFilterLabel} current={filter} />
      {error ? (
        <p className="f-note" data-tone="bad" role="alert">
          Не удалось загрузить список. Обновите страницу.
        </p>
      ) : rows.length ? (
        <ul className="f-rows">
          {rows.map((item) => (
            <RequestRow key={item.id} item={item} name={names.get(item.student_id) ?? "Участник"} canDecide={staff.role === "admin"} returnTo={returnTo} />
          ))}
        </ul>
      ) : (
        <p className="f-rows__empty">В этом списке пока пусто.</p>
      )}
      <ConsolePager path="/admin/requests" params={{ status: filter }} page={page} hasNext={hasNext} />
    </>
  );
}
