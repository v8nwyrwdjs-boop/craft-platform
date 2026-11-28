"use client";

import { useFormStatus } from "react-dom";

/** Кнопка отправки формы: пока действие выполняется, она заблокирована, чтобы двойной щелчок не повторил решение. */
export function SubmitButton({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending || undefined}>
      {children}
    </button>
  );
}
