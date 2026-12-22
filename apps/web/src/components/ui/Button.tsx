import type { ButtonHTMLAttributes } from 'react';

/** Composant provisoire, à remplacer par celui du Design System. */
export function Button({ type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      type={type}
      className="min-h-11 rounded border border-slate-400 bg-white px-4 text-slate-900 hover:bg-slate-100"
    />
  );
}
