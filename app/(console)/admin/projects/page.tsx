import type { Metadata } from "next";
import { ConsoleHead, ConsolePager } from "@/components/console-parts";
import { profileNames, requireStaff, shortDate } from "@/lib/admin";
import { PAGE_SIZE, pageParam, pageRange } from "@/lib/admin-rules";

export const metadata: Metadata = { title: "Проекты" };

type Project = { id: string; student_id: string; title: string; stage: string | null; status: string | null; updated_at: string };

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const staff = await requireStaff({ next: "/admin/projects" });
  const page = pageParam(query.page);
  const [from, to] = pageRange(page);

  const { data, error } = await staff.supabase
    .from("student_projects")
    .select("id,student_id,title,stage,status,updated_at")
    .order("updated_at", { ascending: false })
    .range(from, to);

  const rows = ((data ?? []) as Project[]).slice(0, PAGE_SIZE);
  const hasNext = (data ?? []).length > PAGE_SIZE;
  const names = await profileNames(staff.supabase, rows.map((row) => row.student_id));

  return (
    <>
      <ConsoleHead title="Проекты" lead="Проекты, которые ученики завели в кабинете. Сначала те, что менялись недавно." />
      {error ? (
        <p className="f-note" data-tone="bad" role="alert">
          Не удалось загрузить список. Обновите страницу.
        </p>
      ) : rows.length ? (
        <ul className="f-rows">
          {rows.map((project) => (
            <li key={project.id}>
              <div>
                <h3>{project.title}</h3>
                <p className="f-rows__meta">
                  <span>{names.get(project.student_id) ?? "Участник"}</span>
                  <span>Обновлён {shortDate(project.updated_at)}</span>
                </p>
              </div>
              <div className="f-rows__chips">
                {project.stage ? <span className="f-chip">{project.stage}</span> : null}
                {project.status ? <span className="f-chip">{project.status}</span> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="f-rows__empty">Проекты появятся здесь, когда ученики создадут их в кабинете.</p>
      )}
      <ConsolePager path="/admin/projects" params={{}} page={page} hasNext={hasNext} />
    </>
  );
}
