import { Icon, type IconName } from './Icon';

export interface IconButtonProps {
  readonly icon: IconName;
  readonly label: string;
  readonly disabled?: boolean;
  readonly onClick: () => void;
}

export function IconButton({ icon, label, disabled = false, onClick }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      // Remonter vite de plusieurs écrans est voulu : voir double-click-guard.
      data-repeatable={icon === 'back' ? '' : undefined}
      onClick={onClick}
      className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full disabled:cursor-default disabled:opacity-60"
    >
      <Icon name={icon} size={26} />
    </button>
  );
}
