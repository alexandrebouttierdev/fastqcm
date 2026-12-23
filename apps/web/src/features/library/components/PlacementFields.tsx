import type { ThemeBranch } from '@fastqcm/application';
import { useId } from 'react';
import { Field } from '@/components/ui/Field';

export interface Placement {
  readonly themeName: string;
  readonly subthemeName: string;
}

export interface PlacementFieldsProps extends Placement {
  readonly themes: readonly ThemeBranch[];
  readonly onChange: (placement: Placement) => void;
}

/** Thème et sous-thème en saisie libre : un nom existant est réutilisé, un nouveau est créé. */
export function PlacementFields({
  themeName,
  subthemeName,
  themes,
  onChange,
}: PlacementFieldsProps) {
  const subthemes = themes.flatMap((branch) =>
    branch.theme.name === themeName ? branch.subthemes : [],
  );
  return (
    <>
      <NameField
        label="Thème"
        value={themeName}
        onChange={(value) => {
          onChange({ themeName: value, subthemeName });
        }}
        suggestions={themes.map(({ theme }) => theme.name)}
      />
      <NameField
        label="Sous-thème"
        value={subthemeName}
        onChange={(value) => {
          onChange({ themeName, subthemeName: value });
        }}
        suggestions={subthemes.map(({ subtheme }) => subtheme.name)}
      />
    </>
  );
}

interface NameFieldProps {
  readonly label: string;
  readonly value: string;
  readonly suggestions: readonly string[];
  readonly onChange: (value: string) => void;
}

function NameField({ label, value, suggestions, onChange }: NameFieldProps) {
  const listId = useId();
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
