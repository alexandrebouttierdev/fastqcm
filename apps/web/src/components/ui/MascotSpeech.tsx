import type { ReactNode } from 'react';
import { Mascot, type MascotMood } from './Mascot';

export interface MascotSpeechProps {
  readonly mood: MascotMood;
  readonly children: ReactNode;
}

/** La mascotte et sa bulle de parole. */
export function MascotSpeech({ mood, children }: MascotSpeechProps) {
  return (
    <div className="flex items-center gap-4 max-[359px]:gap-3">
      {/* Sur un très petit écran, la place revient au texte. */}
      <div className="w-26 shrink-0 max-[359px]:w-16">
        <Mascot mood={mood} />
      </div>
      <div className="relative min-w-0 flex-1 origin-left rounded-3xl motion-safe:animate-pop-in border-2 border-line bg-surface px-4 py-3 text-ink">
        <span
          aria-hidden="true"
          className="absolute top-1/2 -left-[9px] size-4 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-line bg-surface"
        />
        {children}
      </div>
    </div>
  );
}
