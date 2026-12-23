import type { SeriesRequest } from '@fastqcm/application';
import { SERIES_LIMITS } from '@fastqcm/json-contract';
import { Field } from '@/components/ui/Field';
import { difficultyLabels } from '../labels';

const DEFAULT_SECONDS = { per_question: 30, whole_series: 600 } as const;

const timerLabels = {
  none: 'Aucun',
  per_question: 'Par question',
  whole_series: 'Pour toute la série',
} as const;

type TimerMode = SeriesRequest['timer']['mode'];

const keysOf = <TKey extends string>(labels: Readonly<Record<TKey, string>>) =>
  Object.keys(labels) as TKey[];

export interface RequestFieldsProps {
  readonly request: SeriesRequest;
  readonly onChange: (changes: Partial<SeriesRequest>) => void;
}

export function RequestFields({ request, onChange }: RequestFieldsProps) {
  const { subject, title, difficulty, questionCount, timer } = request;
  return (
    <>
      <Field
        label="Sujet et niveau"
        hint="Par exemple : la Révolution française, niveau 4e, avec les dates importantes."
      >
        <textarea
          required
          rows={3}
          maxLength={2000}
          value={subject}
          onChange={(event) => {
            onChange({ subject: event.target.value });
          }}
          className="field"
        />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Questions">
          <input
            type="number"
            required
            min={1}
            max={SERIES_LIMITS.questions}
            value={questionCount || ''}
            onChange={(event) => {
              onChange({ questionCount: event.target.valueAsNumber || 0 });
            }}
            className="field"
          />
        </Field>
        <Field label="Difficulté">
          <select
            value={difficulty}
            onChange={(event) => {
              onChange({ difficulty: event.target.value as SeriesRequest['difficulty'] });
            }}
            className="field"
          >
            {keysOf(difficultyLabels).map((key) => (
              <option key={key} value={key}>
                {difficultyLabels[key]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <details>
        <summary className="flex min-h-6 w-fit cursor-pointer items-center font-bold underline underline-offset-4">
          Titre et chronomètre
        </summary>
        <div className="mt-3 flex flex-col gap-4">
          <Field label="Titre" hint="Facultatif : sinon, l’IA en propose un.">
            <input
              maxLength={SERIES_LIMITS.title}
              value={title}
              onChange={(event) => {
                onChange({ title: event.target.value });
              }}
              className="field"
            />
          </Field>
          <Field
            label="Chronomètre"
            hint="Enregistré dans la série. Les modes actuels ne l’appliquent pas encore."
          >
            <select
              value={timer.mode}
              onChange={(event) => {
                const mode = event.target.value as TimerMode;
                onChange({
                  timer: mode === 'none' ? { mode } : { mode, seconds: DEFAULT_SECONDS[mode] },
                });
              }}
              className="field"
            >
              {keysOf(timerLabels).map((mode) => (
                <option key={mode} value={mode}>
                  {timerLabels[mode]}
                </option>
              ))}
            </select>
          </Field>
          {timer.mode !== 'none' && (
            <Field label="Durée en secondes">
              <input
                type="number"
                required
                min={1}
                max={SERIES_LIMITS.timerSeconds}
                value={timer.seconds || ''}
                onChange={(event) => {
                  onChange({ timer: { ...timer, seconds: event.target.valueAsNumber || 0 } });
                }}
                className="field"
              />
            </Field>
          )}
        </div>
      </details>
    </>
  );
}
