import type { ButtonHTMLAttributes } from 'react';

const tones = {
  cobalt: 'relief bg-cobalt text-white [--edge:var(--color-cobalt-edge)]',
  white: 'relief bg-white text-night [--edge:#a9b8f5]',
  surface: 'relief border-2 border-line bg-surface text-ink [--edge:var(--line)]',
  /** Contraste avec la page dans les deux thèmes. */
  ink: 'relief bg-ink text-page [--edge:var(--muted)]',
  ok: 'relief bg-ok text-page [--edge:color-mix(in_srgb,var(--ok),black_40%)]',
  ko: 'relief bg-ko text-page [--edge:color-mix(in_srgb,var(--ko),black_40%)]',
  link: 'underline underline-offset-4',
} as const;

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  readonly tone?: keyof typeof tones;
  readonly isWide?: boolean;
}

export function Button({
  type = 'button',
  tone = 'surface',
  isWide = false,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={`inline-flex min-h-13 cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-2 font-display text-lg/tight font-extrabold disabled:cursor-default disabled:opacity-60 ${tones[tone]} ${isWide ? 'w-full' : ''}`}
    />
  );
}
