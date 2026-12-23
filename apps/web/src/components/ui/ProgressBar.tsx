import type { CSSProperties } from 'react';

export interface ProgressBarProps {
  readonly value: number;
  readonly max: number;
  readonly tone: 'mint' | 'sun';
}

/** Décorative : le compte est toujours écrit à côté. */
export function ProgressBar({ value, max, tone }: ProgressBarProps) {
  return (
    <div
      aria-hidden="true"
      className={`h-5 min-w-0 flex-1 overflow-hidden rounded-full ${tone === 'sun' ? 'bg-cobalt-edge' : 'bg-line'}`}
    >
      {value > 0 && (
        <div
          className={`h-full min-w-5 rounded-full px-2 py-1 motion-safe:animate-grow ${tone === 'sun' ? 'bg-sun' : 'bg-mint'}`}
          style={
            {
              width: toPercentage(value, max),
              '--from': toPercentage(value - 1, max),
            } as CSSProperties
          }
        >
          <div className="h-1 rounded-full bg-white/50" />
        </div>
      )}
    </div>
  );
}

function toPercentage(value: number, max: number): string {
  return `${String((100 * value) / max)}%`;
}
