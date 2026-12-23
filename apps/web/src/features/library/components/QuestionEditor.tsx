import { setCorrectAnswer, type DraftQuestion } from '@fastqcm/application';
import { SERIES_LIMITS } from '@fastqcm/json-contract';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { questionTypeLabels } from '../labels';

export interface QuestionEditorProps {
  readonly question: DraftQuestion;
  readonly canRemove: boolean;
  readonly generateId: () => string;
  readonly onChange: (question: DraftQuestion) => void;
  readonly onChangeType: (type: DraftQuestion['type']) => void;
  readonly onRemove: () => void;
}

export function QuestionEditor({
  question,
  canRemove,
  generateId,
  onChange,
  onChangeType,
  onRemove,
}: QuestionEditorProps) {
  const [isRemoving, setIsRemoving] = useState(false);
  const { type, text, answers, explanation } = question;
  const isTrueFalse = type === 'true_false';
  const isMultiple = type === 'multiple_choice';

  return (
    <div className="flex flex-col gap-4 pt-4">
      <Field label="Question">
        <textarea
          rows={3}
          value={text}
          onChange={(event) => {
            onChange({ ...question, text: event.target.value });
          }}
          className="field"
        />
      </Field>
      <Field label="Type">
        <select
          value={type}
          onChange={(event) => {
            onChangeType(event.target.value as DraftQuestion['type']);
          }}
          className="field"
        >
          {Object.entries(questionTypeLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>

      <fieldset>
        <legend className="font-bold">Réponses</legend>
        <p className="text-[15px] text-muted">
          {isMultiple ? 'Cochez les bonnes réponses.' : 'Cochez la bonne réponse.'}
        </p>
        <ul className="mt-2 flex flex-col gap-2.5">
          {answers.map((answer, index) => {
            const name = `Réponse ${String(index + 1)}`;
            return (
              <li key={answer.id} className="flex items-center gap-1">
                <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
                  <input
                    type={isMultiple ? 'checkbox' : 'radio'}
                    name={`correct-${question.id}`}
                    aria-label={`${name} : bonne réponse`}
                    checked={answer.is_correct}
                    onChange={(event) => {
                      onChange(setCorrectAnswer(question, answer.id, event.target.checked));
                    }}
                    className="size-6 cursor-pointer accent-ok"
                  />
                </label>
                <input
                  aria-label={name}
                  value={answer.text}
                  readOnly={isTrueFalse}
                  onChange={(event) => {
                    onChange({
                      ...question,
                      answers: answers.map((item) =>
                        item === answer ? { ...item, text: event.target.value } : item,
                      ),
                    });
                  }}
                  className="field mt-0 min-w-0 flex-1 read-only:border-line"
                />
                {!isTrueFalse && (
                  <IconButton
                    icon="close"
                    label={`Retirer la réponse ${String(index + 1)}`}
                    disabled={answers.length <= SERIES_LIMITS.minimumAnswers}
                    onClick={() => {
                      onChange({ ...question, answers: answers.filter((item) => item !== answer) });
                    }}
                  />
                )}
              </li>
            );
          })}
        </ul>
        {!isTrueFalse && answers.length < SERIES_LIMITS.answers && (
          <div className="mt-3.5">
            <Button
              isCompact
              onClick={() => {
                const added = { id: generateId(), text: '', is_correct: false };
                onChange({ ...question, answers: [...answers, added] });
              }}
            >
              <Icon name="plus" size={18} />
              Ajouter une réponse
            </Button>
          </div>
        )}
      </fieldset>

      <Field label="Explication" hint="Facultative, montrée avec la correction.">
        <textarea
          rows={3}
          value={explanation ?? ''}
          onChange={(event) => {
            onChange({ ...question, explanation: event.target.value });
          }}
          className="field"
        />
      </Field>
      {isRemoving ? (
        <div className="flex flex-col gap-3.5 rounded-2xl border-2 border-ko p-3">
          <p>
            <strong>Retirer cette question&nbsp;?</strong> Son texte, ses réponses et son
            explication seront perdus à l’enregistrement.
          </p>
          <Button
            isCompact
            autoFocus
            onClick={() => {
              setIsRemoving(false);
            }}
          >
            Garder la question
          </Button>
          <Button tone="ko" isCompact onClick={onRemove}>
            Retirer la question
          </Button>
        </div>
      ) : (
        <div>
          <Button
            isCompact
            disabled={!canRemove}
            onClick={() => {
              setIsRemoving(true);
            }}
          >
            <Icon name="trash" size={20} />
            Retirer la question
          </Button>
        </div>
      )}
    </div>
  );
}
