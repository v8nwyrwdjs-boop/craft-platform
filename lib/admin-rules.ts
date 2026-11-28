// Правила консоли команды. Файл без импортов: его читают действия, страницы и тесты.

export const PAGE_SIZE = 20;

// ---- Зачисления и заявки ----

export const enrollmentStatuses = ["pending", "active", "completed", "cancelled"] as const;
export type EnrollmentStatus = (typeof enrollmentStatuses)[number];

export const isEnrollmentStatus = (value: unknown): value is EnrollmentStatus =>
  typeof value === "string" && (enrollmentStatuses as readonly string[]).includes(value);

export const enrollmentLabel: Record<EnrollmentStatus, string> = {
  pending: "Ждёт решения",
  active: "Доступ открыт",
  completed: "Завершено",
  cancelled: "Отклонено",
};

/** Допустимые переходы. Их проверяет сервер; кнопки в интерфейсе только повторяют эту таблицу. */
const transitions: Record<EnrollmentStatus, readonly EnrollmentStatus[]> = {
  pending: ["active", "cancelled"],
  active: ["completed", "cancelled"],
  completed: ["active"],
  cancelled: ["pending", "active"],
};

export const nextEnrollmentStatuses = (from: EnrollmentStatus): readonly EnrollmentStatus[] => transitions[from];

export const canTransition = (from: unknown, to: unknown): boolean =>
  isEnrollmentStatus(from) && isEnrollmentStatus(to) && transitions[from].includes(to);

const actionLabels: Record<string, string> = {
  "pending>active": "Открыть доступ",
  "pending>cancelled": "Отклонить",
  "active>completed": "Отметить завершённым",
  "active>cancelled": "Закрыть доступ",
  "completed>active": "Вернуть доступ",
  "cancelled>pending": "Вернуть в ожидание",
  "cancelled>active": "Открыть доступ",
};

export const transitionLabel = (from: EnrollmentStatus, to: EnrollmentStatus): string => actionLabels[`${from}>${to}`] ?? to;

export const requestFilters = ["pending", "active", "completed", "cancelled", "all"] as const;
export type RequestFilter = (typeof requestFilters)[number];
export const requestFilterLabel: Record<RequestFilter, string> = {
  pending: "Ждут решения",
  active: "Доступ открыт",
  completed: "Завершены",
  cancelled: "Отклонены",
  all: "Все",
};

// ---- Сдачи заданий ----

export const submissionStatuses = ["submitted", "reviewing", "revision_requested", "accepted"] as const;
export type SubmissionStatus = (typeof submissionStatuses)[number];

export const submissionLabel: Record<SubmissionStatus, string> = {
  submitted: "Отправлено",
  reviewing: "На проверке",
  revision_requested: "Нужны доработки",
  accepted: "Принято",
};

/** Что может выбрать проверяющий: вернуться к «Отправлено» нельзя. */
export const reviewDecisions = ["reviewing", "revision_requested", "accepted"] as const;
export type ReviewDecision = (typeof reviewDecisions)[number];
export const isReviewDecision = (value: unknown): value is ReviewDecision =>
  typeof value === "string" && (reviewDecisions as readonly string[]).includes(value);

export const reviewFilters = ["open", "revision_requested", "accepted", "all"] as const;
export type ReviewFilter = (typeof reviewFilters)[number];
export const reviewFilterLabel: Record<ReviewFilter, string> = {
  open: "Ждут проверки",
  revision_requested: "На доработке",
  accepted: "Приняты",
  all: "Все",
};

/** Статусы сдач для фильтра; null значит «без ограничения». */
export function submissionStatusesFor(filter: ReviewFilter): SubmissionStatus[] | null {
  if (filter === "open") return ["submitted", "reviewing"];
  if (filter === "revision_requested") return ["revision_requested"];
  if (filter === "accepted") return ["accepted"];
  return null;
}

// ---- Разбор параметров адреса ----

/** Первое строковое значение параметра адреса. */
export function firstParam(value: unknown): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return typeof raw === "string" ? raw : undefined;
}

/** Адрес страницы консоли с параметрами: пустые значения пропускаются, пробелы кодируются как %20. */
export function consoleHref(path: string, params: Record<string, string | number | undefined>): string {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== "")
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
    .join("&");
  return query ? `${path}?${query}` : path;
}

export function pickFilter<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  const raw = Array.isArray(value) ? value[0] : value;
  return typeof raw === "string" && (allowed as readonly string[]).includes(raw) ? (raw as T) : fallback;
}

/** Номер страницы: целое от 1 до 1000, всё остальное считается первой страницей. */
export function pageParam(value: unknown): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = typeof raw === "string" && /^\d{1,4}$/.test(raw) ? Number(raw) : 1;
  return page >= 1 && page <= 1000 ? page : 1;
}

/** Границы строк для запроса .range(): страница 1 даёт [0, PAGE_SIZE]; лишняя строка показывает, что есть следующая страница. */
export function pageRange(page: number): [number, number] {
  const from = (page - 1) * PAGE_SIZE;
  return [from, from + PAGE_SIZE];
}

// Управляющие символы и знаки, которые меняют смысл шаблона ilike или фильтра PostgREST.
const QUERY_STRIP = /[\u0000-\u001F\u007F-\u009F%_\\*(),."']/g;

/** Поисковая строка для имени ученика: до 60 символов, без шаблонных знаков. */
export function cleanQuery(value: unknown): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== "string") return "";
  return raw.replace(QUERY_STRIP, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

// ---- Возврат после действия ----

const RETURN_PATH = /^\/admin(?:\/(?:requests|students|reviews|projects|guide))?(?:\?[A-Za-z0-9=&_.%-]{0,400})?$/;

/** Куда вернуться после действия: только страницы консоли, иначе запасной адрес. */
export function consoleReturn(value: unknown, fallback = "/admin"): string {
  return typeof value === "string" && RETURN_PATH.test(value) ? value : fallback;
}

/** Адрес возврата с новыми флагами; прежние done и error снимаются. */
export function withFlags(path: string, flags: Record<string, string>): string {
  const [base, query = ""] = path.split("?");
  const params = new URLSearchParams(query);
  params.delete("done");
  params.delete("error");
  for (const [key, value] of Object.entries(flags)) params.set(key, value);
  const text = params.toString();
  return text ? `${base}?${text}` : base;
}

// ---- Сообщения ----

export const consoleNotices = {
  done: {
    enrolled: "Доступ к программе открыт.",
    status: "Статус обновлён.",
    reviewed: "Обратная связь сохранена, статус работы обновлён.",
  } as Record<string, string>,
  error: {
    denied: "Это действие доступно только администратору.",
    student: "Не удалось найти ученика.",
    enrollment: "Не удалось открыть доступ. Попробуйте ещё раз.",
    transition: "Статус уже изменили или такой переход невозможен. Обновите страницу.",
    missing: "Запись не найдена или к ней нет доступа.",
    review: "Проверьте текст обратной связи и выбранный статус.",
    feedback: "Не удалось сохранить обратную связь.",
    status: "Обратная связь сохранена, но статус работы не обновился.",
    default: "Операция не выполнена.",
  } as Record<string, string>,
};
