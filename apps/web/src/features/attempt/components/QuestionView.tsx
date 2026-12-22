import type { AttemptInProgress } from '@fastqcm/application';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';

export interface QuestionViewProps {
  readonly attempt: AttemptInProgress;
  readonly isBusy: boolean;
  readonly onAnswer: (answerIds: readonly string[]) => void;
  readonly onLeave: () => void;
}

export function QuestionView({ attempt, isBusy, onAnswer, onLeave }: QuestionViewProps) {
  const { question, questionNumber, questionCount } = attempt;
  const [checkedIds, setCheckedIds] = useState<readonly string[]>([]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const answeredRef = useRef<HTMLParagraphElement>(null);
  const isAnswered = question.selectedAnswerIds.length > 0;
  const nextLabel = questionNumber === questionCount ? 'Voir le résultat' : 'Suivante';
  const leaveLabel = isAnswered ? nextLabel : 'Passer sans répondre';

  // Le bouton utilisé disparaît : le clavier et le lecteur d'écran suivent la partie.
  useEffect(() => {
    (isAnswered ? answeredRef : headingRef).current?.focus();
  }, [isAnswered]);

  return (
    <>
      <p className="mt-4">
        Question {questionNumber} sur {questionCount}
      </p>
      <h2
        id="question-text"
        ref={headingRef}
        tabIndex={-1}
        className="mt-1 text-lg font-semibold whitespace-pre-wrap wrap-anywhere"
      >
        {question.text}
      </h2>

      {question.type === 'multiple_choice' ? (
        <fieldset aria-labelledby="question-text" disabled={isAnswered || isBusy} className="mt-4">
          <p>Plusieurs réponses possibles.</p>
          {question.answers.map(({ id, text }) => (
            <label key={id} className="mt-2 flex min-h-11 gap-3 border border-slate-400 p-3">
              <input
                type="checkbox"
                checked={(isAnswered ? question.selectedAnswerIds : checkedIds).includes(id)}
                onChange={(event) => {
                  setCheckedIds(
                    event.target.checked
                      ? [...checkedIds, id]
                      : checkedIds.filter((checkedId) => checkedId !== id),
                  );
                }}
              />
              <span className="whitespace-pre-wrap wrap-anywhere">{text}</span>
            </label>
          ))}
        </fieldset>
      ) : (
        // Des boutons, et non des boutons radio : une flèche du clavier y validerait la réponse.
        <ul aria-labelledby="question-text" className="mt-4">
          {question.answers.map(({ id, text }) => (
            <li key={id} className="mt-2">
              <button
                type="button"
                aria-pressed={question.selectedAnswerIds.includes(id)}
                disabled={isAnswered || isBusy}
                onClick={() => {
                  onAnswer([id]);
                }}
                className="min-h-11 w-full border border-slate-400 p-3 text-left whitespace-pre-wrap wrap-anywhere enabled:hover:bg-slate-100 aria-pressed:border-slate-900 aria-pressed:bg-slate-200 aria-pressed:font-semibold"
              >
                {text}
              </button>
            </li>
          ))}
        </ul>
      )}

      {isAnswered && (
        <p ref={answeredRef} tabIndex={-1} className="mt-4">
          Réponse enregistrée.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        {question.type === 'multiple_choice' && !isAnswered && (
          <Button
            disabled={isBusy || checkedIds.length === 0}
            onClick={() => {
              onAnswer(checkedIds);
            }}
          >
            Valider
          </Button>
        )}
        <Button disabled={isBusy} onClick={onLeave}>
          {leaveLabel}
        </Button>
      </div>
    </>
  );
}
