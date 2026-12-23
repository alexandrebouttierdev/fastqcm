import type { ImportPreview, ThemeBranch } from '@fastqcm/application';
import { useState, type SyntheticEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import type { ImportChoice } from '../hooks/useLibrary';
import { QuestionReview } from './QuestionReview';
import { describePath, difficultyLabels, matchLabels, warningLabels } from '../labels';

export interface ImportReviewProps {
  readonly preview: ImportPreview;
  readonly themes: readonly ThemeBranch[];
  readonly isBusy: boolean;
  readonly onConfirm: (choice: ImportChoice) => void;
  readonly onIgnore: () => void;
}

export function ImportReview({ preview, themes, isBusy, onConfirm, onIgnore }: ImportReviewProps) {
  const [themeName, setThemeName] = useState('');
  const [subthemeName, setSubthemeName] = useState('');
  const { title, difficulty, questions } = preview.document.series;
  const matchLabel = matchLabels[preview.match.kind];
  const createAction = preview.actions.includes('add') ? 'add' : 'copy';
  const subthemes = themes.flatMap((branch) =>
    branch.theme.name === themeName ? branch.subthemes : [],
  );

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    onConfirm({ action: createAction, themeName, subthemeName });
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-labelledby="import-title"
      className="rounded-3xl border-2 border-line bg-surface p-5"
    >
      <h2 id="import-title" className="text-2xl">
        {title}
      </h2>
      <p>
        {questions.length} question{questions.length > 1 && 's'} · {difficultyLabels[difficulty]}
      </p>
      {matchLabel !== undefined && (
        <p className="mt-2 wrap-anywhere">
          {matchLabel} ({preview.match.series.map((series) => series.title).join(', ')})
        </p>
      )}
      {preview.warnings.length > 0 && (
        <ul className="mt-2 list-disc pl-6">
          {preview.warnings.map(({ code, path }, index) => (
            <li key={index}>
              {describePath(path)} : {warningLabels[code]}
            </li>
          ))}
        </ul>
      )}

      <QuestionReview questions={questions} />

      <div className="mt-4 flex flex-col gap-3">
        <p>Où la ranger ? Choisissez un nom existant ou écrivez-en un nouveau.</p>
        <NameField
          label="Thème"
          value={themeName}
          onChange={setThemeName}
          suggestions={themes.map(({ theme }) => theme.name)}
        />
        <NameField
          label="Sous-thème"
          value={subthemeName}
          onChange={setSubthemeName}
          suggestions={subthemes.map(({ subtheme }) => subtheme.name)}
        />
      </div>

      <div className="mt-5 flex flex-wrap gap-4">
        <Button type="submit" tone="cobalt" disabled={isBusy}>
          {createAction === 'add' ? 'Ajouter' : 'Importer comme copie'}
        </Button>
        {preview.actions.includes('replace') && (
          <Button
            disabled={isBusy}
            onClick={() => {
              onConfirm({ action: 'replace' });
            }}
          >
            Remplacer sur place
          </Button>
        )}
        <Button tone="link" disabled={isBusy} onClick={onIgnore}>
          Ignorer
        </Button>
      </div>
    </form>
  );
}

interface NameFieldProps {
  readonly label: string;
  readonly value: string;
  readonly suggestions: readonly string[];
  readonly onChange: (value: string) => void;
}

/** Saisie libre : un nom existant est réutilisé, un nouveau est créé. */
function NameField({ label, value, suggestions, onChange }: NameFieldProps) {
  const listId = `import-${label}`;
  return (
    <Field label={label}>
      <input
        required
        value={value}
        list={listId}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="field"
      />
      <datalist id={listId}>
        {suggestions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </Field>
  );
}
