import {
  changeQuestionType,
  createDraftQuestion,
  type DraftQuestion,
  type SeriesDraft,
  type ThemeBranch,
} from '@fastqcm/application';
import type { Difficulty } from '@fastqcm/domain';
import { SERIES_LIMITS } from '@fastqcm/json-contract';
import { useEffect, useState } from 'react';
import { ActionBar } from '@/components/layout/ActionBar';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import type { LibraryMessage } from '../hooks/useLibrary';
import { difficultyLabels } from '../labels';
import { LibraryMessageView } from './LibraryMessageView';
import { LibraryPage } from './LibraryPage';
import { PlacementFields } from './PlacementFields';
import { QuestionEditor } from './QuestionEditor';

export interface SeriesEditorProps {
  readonly initialDraft: SeriesDraft;
  readonly themes: readonly ThemeBranch[];
  readonly message: LibraryMessage | undefined;
  readonly isBusy: boolean;
  readonly generateId: () => string;
  readonly onSave: (draft: SeriesDraft) => void;
  readonly onClose: () => void;
}

/** Modification d'une série. Rien n'est enregistré avant « Enregistrer ». */
export function SeriesEditor({
  initialDraft,
  themes,
  message,
  isBusy,
  generateId,
  onSave,
  onClose,
}: SeriesEditorProps) {
  const [draft, setDraft] = useState(initialDraft);
  const [openQuestionId, setOpenQuestionId] = useState<string>();
  const [isLeaving, setIsLeaving] = useState(false);
  /** Réponses remplacées par « Vrai » et « Faux », rendues si l'on revient à un autre type. */
  const [replacedAnswers, setReplacedAnswers] = useState<
    Readonly<Record<string, DraftQuestion['answers']>>
  >({});
  const isChanged = draft !== initialDraft;
  const { content } = draft;
  const { title, description, difficulty, settings, questions } = content;

  useEffect(() => {
    if (!isChanged) {
      return;
    }
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
    };
  }, [isChanged]);

  // Les erreurs s'affichent en haut de la page, loin du bouton Enregistrer.
  useEffect(() => {
    if (message?.kind === 'error') {
      window.scrollTo(0, 0);
    }
  }, [message]);

  const update = (changes: Partial<SeriesDraft['content']>) => {
    setDraft({ ...draft, content: { ...content, ...changes } });
  };
  const updateQuestion = (id: string, change: (question: DraftQuestion) => DraftQuestion[]) => {
    update({
      questions: questions.flatMap((question) =>
        question.id === id ? change(question) : [question],
      ),
    });
  };
  const changeType = (question: DraftQuestion, type: DraftQuestion['type']) => {
    if (type === 'true_false') {
      setReplacedAnswers({ ...replacedAnswers, [question.id]: question.answers });
    }
    const answers =
      question.type === 'true_false'
        ? (replacedAnswers[question.id] ?? question.answers)
        : question.answers;
    updateQuestion(question.id, () => [
      changeQuestionType({ ...question, answers }, type, generateId),
    ]);
  };

  return (
    <LibraryPage
      title="Modifier la série"
      backLabel="Retour à la bibliothèque"
      onBack={() => {
        if (isChanged) {
          setIsLeaving(true);
        } else {
          onClose();
        }
      }}
    >
      <LibraryMessageView message={message} isFromAi={false} />
      {/* Pas de formulaire : Entrée dans un champ enregistrerait la série et fermerait l'éditeur. */}
      <div className="flex flex-1 flex-col gap-5">
        <section className="flex flex-col gap-4 rounded-3xl border-2 border-line bg-surface p-4">
          <Field label="Titre">
            <input
              value={title}
              onChange={(event) => {
                update({ title: event.target.value });
              }}
              className="field"
            />
          </Field>
          <PlacementFields
            themeName={draft.themeName}
            subthemeName={draft.subthemeName}
            themes={themes}
            onChange={(placement) => {
              setDraft({ ...draft, ...placement });
            }}
          />
          <Field label="Description" hint="Facultative.">
            <textarea
              rows={2}
              value={description ?? ''}
              onChange={(event) => {
                update({ description: event.target.value });
              }}
              className="field"
            />
          </Field>
          <div className="grid grid-cols-2 items-end gap-4">
            <Field label="Difficulté">
              <select
                value={difficulty}
                onChange={(event) => {
                  update({ difficulty: event.target.value as Difficulty });
                }}
                className="field"
              >
                {Object.entries(difficultyLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Seuil de réussite (%)">
              <input
                type="number"
                inputMode="decimal"
                min={0}
                max={SERIES_LIMITS.passThreshold}
                step="any"
                // Un champ vidé vaut NaN, refusé à l'enregistrement.
                value={Number.isNaN(settings.pass_threshold) ? '' : settings.pass_threshold}
                onChange={(event) => {
                  update({ settings: { ...settings, pass_threshold: event.target.valueAsNumber } });
                }}
                className="field"
              />
            </Field>
          </div>
        </section>

        <section aria-labelledby="questions-title" className="flex flex-col gap-3">
          <h2 id="questions-title" className="text-[21px]">
            Questions ({questions.length})
          </h2>
          <ol className="flex flex-col gap-3">
            {questions.map((question, index) => {
              const isOpen = question.id === openQuestionId;
              return (
                <li
                  key={question.id}
                  className="rounded-3xl border-2 border-line bg-surface px-4 py-2"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => {
                      setOpenQuestionId(isOpen ? undefined : question.id);
                    }}
                    className="flex min-h-11 w-full cursor-pointer items-center gap-2 text-left font-bold"
                  >
                    <span className="line-clamp-2 min-w-0 flex-1 wrap-anywhere">
                      {index + 1}. {question.text === '' ? 'Nouvelle question' : question.text}
                    </span>
                    <Icon name={isOpen ? 'close' : 'edit'} size={20} />
                  </button>
                  {isOpen && (
                    <QuestionEditor
                      question={question}
                      canRemove={questions.length > 1}
                      generateId={generateId}
                      onChange={(changed) => {
                        updateQuestion(question.id, () => [changed]);
                      }}
                      onChangeType={(type) => {
                        changeType(question, type);
                      }}
                      onRemove={() => {
                        updateQuestion(question.id, () => []);
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ol>
          {questions.length < SERIES_LIMITS.questions && (
            <Button
              isWide
              onClick={() => {
                const added = createDraftQuestion(generateId);
                update({ questions: [...questions, added] });
                setOpenQuestionId(added.id);
              }}
            >
              <Icon name="plus" size={20} />
              Ajouter une question
            </Button>
          )}
        </section>

        <ActionBar>
          {isLeaving ? (
            <div className="flex flex-col gap-3.5">
              <p role="alert">Vos modifications ne sont pas enregistrées.</p>
              <Button
                tone="cobalt"
                isWide
                autoFocus
                onClick={() => {
                  setIsLeaving(false);
                }}
              >
                Continuer la modification
              </Button>
              <Button tone="ko" isWide onClick={onClose}>
                Quitter sans enregistrer
              </Button>
            </div>
          ) : (
            <Button
              tone="cobalt"
              isWide
              disabled={isBusy || !isChanged}
              onClick={() => {
                onSave(draft);
              }}
            >
              Enregistrer
            </Button>
          )}
        </ActionBar>
      </div>
    </LibraryPage>
  );
}
