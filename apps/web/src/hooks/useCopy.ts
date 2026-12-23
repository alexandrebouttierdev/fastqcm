import { useState } from 'react';

export interface CopyResult {
  readonly text: string;
  readonly isCopied: boolean;
}

/** Copie un texte et garde le résultat à afficher : le navigateur peut refuser. */
export function useCopy() {
  const [result, setResult] = useState<CopyResult>();

  const copy = async (text: string) => {
    let isCopied = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      isCopied = false;
    }
    setResult({ text, isCopied });
  };

  return {
    result,
    copy,
    reset: () => {
      setResult(undefined);
    },
  };
}
