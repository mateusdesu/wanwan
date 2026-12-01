"use client";
import { useId, useRef } from "react";
import { SubmitButton } from "./ui";

/**
 * Ação destrutiva que não dá para desfazer: pede confirmação num <dialog> nativo
 * (foco preso e Esc de graça). "Cancelar" recebe o foco; o botão destrutivo nunca é o padrão.
 */
export function ConfirmButton({
  action, title, message, confirmLabel, className, children,
}: {
  action: () => Promise<void>;
  title: string;
  message: string;
  confirmLabel: string;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  return (
    <>
      <button type="button" className={className} onClick={() => ref.current?.showModal()}>{children}</button>
      <dialog ref={ref} className="alert-dialog" aria-labelledby={`${id}t`} aria-describedby={`${id}m`}>
        <h2 id={`${id}t`} className="section-title">{title}</h2>
        <p id={`${id}m`} className="mt-2 text-sm text-muted">{message}</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" autoFocus className="btn-ghost" onClick={() => ref.current?.close()}>Cancelar</button>
          <form action={async () => { await action(); ref.current?.close(); }} className="grid">
            <SubmitButton className="btn-ghost btn-destructive">{confirmLabel}</SubmitButton>
          </form>
        </div>
      </dialog>
    </>
  );
}
