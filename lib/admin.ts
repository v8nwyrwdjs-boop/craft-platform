import { cache } from "react";
import { redirect } from "next/navigation";
import { productBySlug } from "@/lib/catalog";
import { isStaffRole } from "@/lib/chat";
import { curriculum } from "@/lib/curriculum";
import { createClient, hasSupabaseConfig } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;
export type StaffRole = "admin" | "mentor";
export type Staff = { supabase: Client; userId: string; email: string; role: StaffRole };

/**
 * Сотрудник из сессии. Роль берётся только из app_metadata, которое меняет владелец проекта, не пользователь.
 * Результат кэшируется на один запрос, поэтому оболочка и страница не ходят в Auth дважды.
 */
const loadStaff = cache(async (): Promise<Staff | "setup" | "anonymous" | "forbidden"> => {
  if (!hasSupabaseConfig()) return "setup";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "anonymous";
  const role = user.app_metadata?.role;
  if (!isStaffRole(role)) return "forbidden";
  return { supabase, userId: user.id, email: user.email ?? "", role: role as StaffRole };
});

/** Пускает только команду. Страницы и действия вызывают её сами: проверка в оболочке не заменяет проверку в запросе. */
export async function requireStaff(options: { admin?: boolean; next?: string } = {}): Promise<Staff> {
  const staff = await loadStaff();
  if (staff === "setup") redirect("/login");
  if (staff === "anonymous") redirect(`/login?next=${encodeURIComponent(options.next ?? "/admin")}`);
  if (staff === "forbidden") redirect("/dashboard");
  if (options.admin && staff.role !== "admin") redirect("/admin?error=denied");
  return staff;
}

export type ConsoleCounts = { requests: number; reviews: number; chats: number | null };

/** Числа для разделов. chats равно null, пока таблицы чата не созданы миграцией. */
export const consoleCounts = cache(async (staff: Staff): Promise<ConsoleCounts> => {
  const { supabase } = staff;
  const [requests, reviews, chats] = await Promise.all([
    supabase.from("enrollments").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("assignment_submissions").select("id", { count: "exact", head: true }).in("status", ["submitted", "reviewing"]),
    supabase.from("chat_threads").select("id", { count: "exact", head: true }).eq("status", "open").eq("last_author_kind", "student"),
  ]);
  return { requests: requests.count ?? 0, reviews: reviews.count ?? 0, chats: chats.error ? null : (chats.count ?? 0) };
});

/** Имена по списку id одним запросом. */
export async function profileNames(supabase: Client, ids: string[]): Promise<Map<string, string>> {
  const unique = Array.from(new Set(ids));
  if (!unique.length) return new Map();
  const { data } = await supabase.from("profiles").select("id,display_name").in("id", unique);
  return new Map((data ?? []).map((row: { id: string; display_name: string | null }) => [row.id, row.display_name?.trim() || "Участник"]));
}

export const programTitle = (slug: string): string => productBySlug(slug)?.title ?? slug;

/** «Идея и возможности, урок 1. От интереса к проблеме» по slug вида idea-1. */
export function lessonLabel(slug: string): string {
  for (const item of curriculum) {
    const prefix = `${item.slug}-`;
    if (!slug.startsWith(prefix)) continue;
    const index = Number(slug.slice(prefix.length)) - 1;
    const lesson = item.lessons[index];
    if (lesson) return `${item.title}, урок ${index + 1}. ${lesson.title}`;
  }
  return slug;
}

export type Probe = "ready" | "missing" | "unknown";

/** Созданы ли таблицы чата. Отсутствие таблицы PostgREST сообщает кодами PGRST205 или 42P01. */
export async function probeChat(supabase: Client): Promise<Probe> {
  const { error } = await supabase.from("chat_threads").select("id", { count: "exact", head: true });
  if (!error) return "ready";
  return error.code === "PGRST205" || error.code === "42P01" ? "missing" : "unknown";
}

export const shortDate = (value: string): string =>
  new Date(value).toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Moscow" });
