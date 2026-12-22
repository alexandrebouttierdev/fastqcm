import type { ReactNode } from 'react';

/** Gabarit provisoire, à remplacer après validation des maquettes. */
export function PageShell({ children }: { readonly children: ReactNode }) {
  return <main className="mx-auto max-w-xl p-6 text-slate-900">{children}</main>;
}
