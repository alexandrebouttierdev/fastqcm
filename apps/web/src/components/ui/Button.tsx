import type { ButtonHTMLAttributes } from 'react';

const tones = {
  cobalt: 'relief bg-cobalt text-white [--edge:var(--color-cobalt-edge)]',
  white: 'relief bg-white text-night [--edge:#a9b8f5]',
  sun: 'relief bg-sun text-night [--edge:var(--color-sun-edge)]',
  /** Sur une carte colorée, identique dans les deux thèmes. */
  night: 'relief bg-night text-white [--edge:#6e74c9]',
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
  readonly isCompact?: boolean;
}

export function Button({
  type = 'button',
  tone = 'surface',
  isWide = false,
  isCompact = false,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl py-2 font-display font-extrabold disabled:cursor-default disabled:opacity-60 ${isCompact ? 'min-h-12 px-3.5 text-base' : 'min-h-13 px-5 text-lg/tight'} ${tones[tone]} ${isWide ? 'w-full' : ''}`}
    />
  );
}
