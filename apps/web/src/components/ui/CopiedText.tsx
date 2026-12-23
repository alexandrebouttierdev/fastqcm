export interface CopiedTextProps {
  readonly text: string;
  readonly isCopied: boolean;
}

/** Résultat d'une copie. Si le navigateur l'a refusée, le texte reste à copier à la main. */
export function CopiedText({ text, isCopied }: CopiedTextProps) {
  return (
    <div className={`rounded-2xl px-4 py-3 ${isCopied ? 'bg-ok-soft' : 'bg-ko-soft'}`}>
      <p className="font-bold">
        {isCopied
          ? 'Copié. Il ne reste plus qu’à coller.'
          : 'La copie automatique a échoué. Sélectionnez tout le texte ci-dessous et copiez-le.'}
      </p>
      <details open={!isCopied}>
        <summary className="flex min-h-6 w-fit cursor-pointer items-center underline underline-offset-4">
          Voir le texte
        </summary>
        <textarea
          readOnly
          rows={8}
          value={text}
          aria-label="Texte à copier"
          onFocus={(event) => {
            event.target.select();
          }}
          className="field text-[15px]"
        />
      </details>
    </div>
  );
}
