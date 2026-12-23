import type { ReactNode } from 'react';

export interface AnswerItemProps {
  readonly index: number;
  readonly children: ReactNode;
}

/** Les réponses arrivent en rebondissant, l'une après l'autre. */
export function AnswerItem({ index, children }: AnswerItemProps) {
  return (
    <li
      style={{ animationDelay: `${String(80 + index * 70)}ms` }}
      className="flex nth-3:last:col-span-2 motion-safe:animate-pop-in"
    >
      {children}
    </li>
  );
}
