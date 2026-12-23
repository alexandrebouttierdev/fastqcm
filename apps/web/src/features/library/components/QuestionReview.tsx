import type { ImportPreview } from '@fastqcm/application';

export interface QuestionReviewProps {
  readonly questions: ImportPreview['document']['series']['questions'];
}

/** Relecture avant l'ajout, qui vaut validation pédagogique (ADR-0014). */
export function QuestionReview({ questions }: QuestionReviewProps) {
  return (
    <details className="mt-4 rounded-2xl bg-page px-4 py-3">
      <summary className="flex min-h-6 cursor-pointer items-center font-bold underline underline-offset-4">
        Relire les questions et leurs réponses
      </summary>
      <p className="mt-2 text-[15px]">
        Une IA peut se tromper : vérifiez les bonnes réponses avant d’ajouter la série.
      </p>
      <ol className="mt-3 flex list-decimal flex-col gap-4 pl-6">
        {questions.map(({ id, text, answers, explanation }) => (
          <li key={id} className="wrap-anywhere">
            <p className="font-bold whitespace-pre-wrap">{text}</p>
            <ul className="mt-1 list-disc pl-5">
              {answers.map((answer) => (
                <li key={answer.id} className="whitespace-pre-wrap">
                  {answer.text}
                  {answer.is_correct && <strong className="text-ok"> (bonne réponse)</strong>}
                </li>
              ))}
            </ul>
            {explanation !== undefined && (
              <p className="mt-1 text-[15px] whitespace-pre-wrap text-muted">{explanation}</p>
            )}
          </li>
        ))}
      </ol>
    </details>
  );
}
