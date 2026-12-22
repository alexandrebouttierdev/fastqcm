/** Reste visible en haut de l'écran : l'action refusée peut se trouver tout en bas de la page. */
export function AttemptAlert({ text }: { readonly text: string | undefined }) {
  return (
    <div
      role="alert"
      className="sticky top-2 z-10 rounded-2xl bg-ko-soft px-4 py-3 font-bold text-ink empty:-mb-5 empty:p-0"
    >
      {text}
    </div>
  );
}
