import type { ReactNode } from 'react';

export interface FieldProps {
  readonly label: string;
  readonly hint?: string;
  /** Un seul champ, avec la classe `field`. */
  readonly children: ReactNode;
}

export function Field({ label, hint, children }: FieldProps) {
  return (
    <label className="block font-bold">
      {label}
      {hint !== undefined && (
        <span className="block text-[15px] font-normal text-muted">{hint}</span>
      )}
      {children}
    </label>
  );
}
