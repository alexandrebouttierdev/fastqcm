import type { MouseEvent } from 'react';
import { Icon } from '@/components/ui/Icon';
import { prepareSound } from '@/lib/sounds';
import { usePlayEffect } from '../effects/effects-context';
import { toLetter } from '../labels';

export type AnswerState = 'idle' | 'selected' | 'right' | 'wrong';

/** Ordre d'affichage : la couleur des tuiles ne dépend que de la place de la réponse. */
const tileTones = [
  'bg-rose [--edge:var(--color-rose-edge)]',
  'bg-sky [--edge:var(--color-sky-edge)]',
  'bg-sun [--edge:var(--color-sun-edge)]',
  'bg-mint [--edge:var(--color-mint-edge)]',
] as const;

const rowTones: Readonly<Record<AnswerState, string>> = {
  idle: 'border-line bg-surface text-ink',
  selected: 'border-cobalt-edge bg-cobalt text-white',
  right: 'border-ok bg-ok-soft text-ink',
  wrong: 'border-ko bg-ko-soft text-ink',
};

const rowMotions: Readonly<Record<AnswerState, string>> = {
  idle: '',
  selected: 'motion-safe:animate-squish',
  right: 'motion-safe:animate-squish',
  wrong: 'motion-safe:animate-shake',
};

const markTones: Readonly<Record<AnswerState, string>> = {
  idle: 'border-current',
  selected: 'border-current',
  right: 'border-ok bg-ok text-page',
  wrong: 'border-ko bg-ko text-page',
};

/** Éclat de bulles au centre du bouton, identique pour une bonne ou une mauvaise réponse. */
function usePickWithEffect(onPick: () => void) {
  const play = usePlayEffect();
  return (event: MouseEvent<HTMLButtonElement>) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    prepareSound();
    play({ kind: 'pop', x: left + width / 2, y: top + height / 2 });
    onPick();
  };
}

export interface AnswerOptionProps {
  readonly index: number;
  readonly text: string;
  readonly isSelected: boolean;
  readonly isLocked: boolean;
  readonly onPick: () => void;
}

/** Grande tuile de couleur. Une fois la réponse validée, seule la tuile choisie reste colorée. */
export function AnswerTile({ index, text, isSelected, isLocked, onPick }: AnswerOptionProps) {
  const handlePick = usePickWithEffect(onPick);
  const isDimmed = isLocked && !isSelected;
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      disabled={isLocked}
      onClick={handlePick}
      className={`relief relative flex min-h-36 w-full items-center justify-center rounded-[26px] px-3.5 pt-14 pb-5 short:min-h-16 short:py-2 short:pl-15 short:text-xl/tight font-display text-[23px]/tight font-extrabold wrap-anywhere whitespace-pre-wrap enabled:cursor-pointer md:text-3xl/tight ${isSelected ? 'motion-safe:animate-squish' : ''} ${
        isDimmed
          ? 'bg-cobalt-edge text-white [--edge:var(--color-cobalt-deep)]'
          : `text-night ${tileTones[index] ?? tileTones[0]}`
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute top-3 left-3 flex size-10 items-center justify-center rounded-full border-3 border-night text-[19px] ${isSelected ? 'bg-night text-white' : 'bg-white text-night'}`}
      >
        {isSelected ? <Icon name="check" /> : toLetter(index)}
      </span>
      {text}
    </button>
  );
}

export interface AnswerRowProps extends AnswerOptionProps {
  readonly state?: AnswerState;
  readonly note?: string | undefined;
  /** Carré quand plusieurs réponses sont possibles, rond sinon. */
  readonly isMultiple: boolean;
}

export function AnswerRow({
  index,
  text,
  isSelected,
  isLocked,
  onPick,
  state = isSelected ? 'selected' : 'idle',
  note,
  isMultiple,
}: AnswerRowProps) {
  const handlePick = usePickWithEffect(onPick);
  const icon = state === 'right' ? 'check' : 'close';
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      disabled={isLocked}
      onClick={handlePick}
      className={`flex min-h-16 w-full items-center gap-3.5 rounded-[22px] border-2 border-b-[7px] py-2 pr-4 pl-3 text-left font-display text-xl/snug font-bold focus-visible:outline-ink enabled:cursor-pointer enabled:active:translate-y-0.5 enabled:active:border-b-[5px] ${rowTones[state]} ${rowMotions[state]}`}
    >
      <span
        aria-hidden="true"
        className={`flex size-10.5 shrink-0 items-center justify-center border-3 text-[19px] font-extrabold ${isMultiple ? 'rounded-[14px]' : 'rounded-full'} ${markTones[state]}`}
      >
        {state === 'right' || state === 'wrong' ? <Icon name={icon} size={24} /> : toLetter(index)}
      </span>
      <span className="min-w-0 flex-1 wrap-anywhere whitespace-pre-wrap">{text}</span>{' '}
      {note !== undefined && <span className="shrink-0 text-base font-extrabold">{note}</span>}
      {state === 'selected' && <Icon name="check" size={28} />}
    </button>
  );
}
