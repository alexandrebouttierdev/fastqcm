/** Sous l'en-tête fixe, par-dessus la page : l'action refusée peut se trouver tout en bas. */
export function AttemptAlert({ text }: { readonly text: string | undefined }) {
  return (
    <div
      role="alert"
      className="fixed inset-x-4 top-20 z-20 mx-auto max-w-xl rounded-2xl border-2 border-ko bg-ko-soft px-4 py-3 font-bold text-ink empty:border-0 empty:p-0"
    >
      {text}
    </div>
  );
}
