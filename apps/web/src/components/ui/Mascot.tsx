export type MascotMood = 'happy' | 'thinking' | 'sorry' | 'cheering';

interface Pose {
  readonly pupils: { readonly x: number; readonly y: number };
  readonly brows?: string;
  readonly mouth: string;
}

const poses: Readonly<Record<MascotMood, Pose>> = {
  happy: { pupils: { x: 0, y: 0 }, mouth: 'M48 70Q60 84 72 70' },
  thinking: { pupils: { x: 3, y: -4 }, brows: 'M70 31L84 28', mouth: 'M54 75Q61 71 68 74' },
  sorry: { pupils: { x: 0, y: 4 }, brows: 'M36 38L48 34M84 38L72 34', mouth: 'M50 79Q60 69 70 79' },
  cheering: { pupils: { x: 0, y: -1 }, mouth: 'M45 67H75Q73 87 60 87Q47 87 45 67Z' },
};

const legs = 'M46 104v14M74 104v14';

/** Un court mouvement à l'apparition de chaque humeur, puis la mascotte se tient tranquille. */
const motions: Readonly<Record<MascotMood, string>> = {
  happy: 'motion-safe:animate-greet',
  thinking: 'motion-safe:animate-ponder',
  sorry: 'motion-safe:animate-shake',
  cheering: 'motion-safe:animate-hop',
};

export interface MascotProps {
  readonly mood: MascotMood;
  readonly size?: number;
}

/** Bulle, la mascotte. Décorative : ce qu'elle exprime est toujours écrit à côté. */
export function Mascot({ mood, size = 104 }: MascotProps) {
  const { pupils, brows, mouth } = poses[mood];
  const isCheering = mood === 'cheering';
  const limbs = isCheering
    ? `M22 58Q6 44 12 24M98 58Q114 44 108 24${legs}`
    : `M20 68Q8 76 10 90M100 66Q112 62 112 48${legs}`;

  return (
    <svg
      aria-hidden="true"
      width={size}
      viewBox="-6 -22 132 150"
      strokeLinecap="round"
      className={`h-auto max-w-full shrink-0 origin-bottom overflow-visible ${motions[mood]}`}
    >
      {/* Liseré blanc : la mascotte reste lisible sur tous les fonds. */}
      <path d={limbs} fill="none" stroke="#fff" strokeWidth="17" />
      <circle cx="60" cy="62" r="51" fill="#fff" />
      <path d={limbs} fill="none" stroke="#2c2e66" strokeWidth="8" />
      <g
        stroke="#fff"
        strokeWidth="9"
        strokeLinejoin="round"
        paintOrder="stroke"
        transform={isCheering ? 'translate(108 16) rotate(18)' : 'translate(112 38) rotate(14)'}
      >
        {/* D'un seul tenant : le liseré entoure le crayon sans séparer ses parties. */}
        <path d="M-6 11V-24L0 -36L6 -24V11Z" />
      </g>
      <g transform={isCheering ? 'translate(108 16) rotate(18)' : 'translate(112 38) rotate(14)'}>
        <rect x="-6" y="-24" width="12" height="32" rx="2" fill="#ffcb3d" />
        <path d="M-6 -24L0 -36L6 -24Z" fill="#f2c48d" />
        <path d="M-2 -32L0 -36L2 -32Z" fill="#1a1b3a" />
        <rect x="-6" y="4" width="12" height="7" rx="2" fill="#ff7391" />
      </g>
      <path
        d="M36 121a10 7 0 0 1 20 0zM64 121a10 7 0 0 1 20 0z"
        fill="#ffcb3d"
        stroke="#fff"
        strokeWidth="9"
        strokeLinejoin="round"
        paintOrder="stroke"
      />
      <circle cx="60" cy="62" r="45" fill="#2c2e66" />
      <path d="M28 48Q34 30 50 25" fill="none" stroke="#6e74c9" strokeWidth="6" />
      <g className="origin-[60px_53px] motion-safe:animate-blink">
        <circle cx="44" cy="53" r="12" fill="#fff" />
        <circle cx="76" cy="53" r="12" fill="#fff" />
        <circle cx={45 + pupils.x} cy={54 + pupils.y} r="6" fill="#1a1b3a" />
        <circle cx={75 + pupils.x} cy={54 + pupils.y} r="6" fill="#1a1b3a" />
      </g>
      <circle cx="31" cy="69" r="6" fill="#ff7391" />
      <circle cx="89" cy="69" r="6" fill="#ff7391" />
      {brows !== undefined && <path d={brows} stroke="#fff" strokeWidth="4" />}
      <path
        d={mouth}
        fill={isCheering ? '#fff' : 'none'}
        stroke={isCheering ? 'none' : '#fff'}
        strokeWidth="5"
      />
      {isCheering && <path d="M52 81Q60 73 68 81Q65 87 60 87Q55 87 52 81Z" fill="#ff7391" />}
    </svg>
  );
}
