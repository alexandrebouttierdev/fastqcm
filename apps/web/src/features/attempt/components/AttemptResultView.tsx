import type { AttemptResult, CorrectedQuestion } from '@fastqcm/application';
import { useEffect, useRef } from 'react';
import { formatDuration, formatNumber, outcomeLabels } from '../labels';

export function AttemptResultView({ result }: { readonly result: AttemptResult }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <>
      <h2 ref={headingRef} tabIndex={-1} className="mt-4 text-lg font-bold">
        {result.passed ? 'Seuil de réussite atteint' : 'Seuil de réussite non atteint'}
      </h2>
      <p className="mt-2">
        {`${formatNumber(result.score)} / ${formatNumber(result.maxScore)} points (${formatNumber(result.percentage)} %)`}
      </p>
      <p>
        Seuil : {formatNumber(result.passThreshold)} % · Durée : {formatDuration(result.elapsedMs)}
      </p>
      {result.questions.map((question, index) => (
        <Correction key={question.id} question={question} number={index + 1} />
      ))}
    </>
  );
}

interface CorrectionProps {
  readonly question: CorrectedQuestion;
  readonly number: number;
}

function Correction({ question, number }: CorrectionProps) {
  const titleId = `correction-${String(number)}`;
  return (
    <article aria-labelledby={titleId} className="mt-6 border-t border-slate-300 pt-4">
      <h3 id={titleId} className="font-semibold whitespace-pre-wrap wrap-anywhere">
        {number}. {question.text}
      </h3>
      <p>
        {outcomeLabels[question.outcome]} · {formatNumber(question.score)} /{' '}
        {formatNumber(question.maxScore)}
      </p>
      <ul className="mt-2 list-disc pl-6">
        {question.answers.map(({ id, text, isCorrect, isSelected }) => (
          <li key={id} className="mt-1">
            <span className="whitespace-pre-wrap wrap-anywhere">{text}</span>
            {isCorrect && <strong> — Bonne réponse</strong>}
            {isSelected && <strong> — Votre réponse</strong>}
          </li>
        ))}
      </ul>
      {question.explanation !== undefined && (
        <p className="mt-2 whitespace-pre-wrap wrap-anywhere">{question.explanation}</p>
      )}
    </article>
  );
}
