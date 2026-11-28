"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/admin";
import { canTransition, consoleReturn, isEnrollmentStatus, isReviewDecision, withFlags } from "@/lib/admin-rules";
import { isUuid } from "@/lib/chat";

/**
 * Действия консоли. Роль проверяется здесь и дублируется правилами базы (RLS): кнопка в интерфейсе
 * ничего не разрешает. Автор обратной связи берётся из сессии, не из формы.
 */

const refresh = () => revalidatePath("/admin", "layout");

export async function reviewSubmission(formData: FormData) {
  const staff = await requireStaff();
  const { supabase } = staff;
  const back = consoleReturn(formData.get("return"), "/admin/reviews");
  const submissionId = formData.get("submission_id");
  const body = String(formData.get("feedback") ?? "").trim();
  const status = formData.get("status");
  if (!isUuid(submissionId) || body.length < 2 || body.length > 10000 || !isReviewDecision(status)) redirect(withFlags(back, { error: "review" }));

  const { data: submission } = await supabase.from("assignment_submissions").select("id,student_id").eq("id", submissionId).maybeSingle();
  if (!submission) redirect(withFlags(back, { error: "missing" }));

  const { error: feedbackError } = await supabase.from("mentor_feedback").insert({
    submission_id: submission.id,
    student_id: submission.student_id,
    mentor_id: staff.userId,
    body,
  });
  if (feedbackError) redirect(withFlags(back, { error: "feedback" }));

  const { error: statusError } = await supabase.from("assignment_submissions").update({ status }).eq("id", submission.id);
  if (statusError) redirect(withFlags(back, { error: "status" }));
  refresh();
  redirect(withFlags(back, { done: "reviewed" }));
}

/** Быстрая выдача доступа к базовой программе из списка учеников. Только администратор. */
export async function activateEnrollment(formData: FormData) {
  const { supabase } = await requireStaff({ admin: true });
  const back = consoleReturn(formData.get("return"), "/admin/students");
  const studentId = formData.get("student_id");
  if (!isUuid(studentId)) redirect(withFlags(back, { error: "student" }));
  const { error } = await supabase
    .from("enrollments")
    .upsert({ student_id: studentId, program_slug: "craft-foundation", status: "active" }, { onConflict: "student_id,program_slug" });
  if (error) redirect(withFlags(back, { error: "enrollment" }));
  refresh();
  redirect(withFlags(back, { done: "enrolled" }));
}

/**
 * Решение по заявке. Только администратор. Переход проверяется по таблице допустимых,
 * а запись обновляется только если статус с момента показа не менялся (второй администратор, повторная отправка).
 */
export async function setEnrollmentStatus(formData: FormData) {
  const { supabase } = await requireStaff({ admin: true });
  const back = consoleReturn(formData.get("return"), "/admin/requests");
  const enrollmentId = formData.get("enrollment_id");
  const next = formData.get("status");
  if (!isUuid(enrollmentId) || !isEnrollmentStatus(next)) redirect(withFlags(back, { error: "missing" }));

  const { data: current } = await supabase.from("enrollments").select("id,status").eq("id", enrollmentId).maybeSingle();
  if (!current) redirect(withFlags(back, { error: "missing" }));
  if (!canTransition(current.status, next)) redirect(withFlags(back, { error: "transition" }));

  const { data: changed, error } = await supabase.from("enrollments").update({ status: next }).eq("id", current.id).eq("status", current.status).select("id");
  if (error || !changed?.length) redirect(withFlags(back, { error: "transition" }));
  refresh();
  redirect(withFlags(back, { done: "status" }));
}
