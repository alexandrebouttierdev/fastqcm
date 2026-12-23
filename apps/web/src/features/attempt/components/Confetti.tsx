const dots = [
  { x: 38, y: 150, r: 10, tone: 'text-rose', isFull: true },
  { x: 70, y: 86, r: 7, tone: 'text-sun', isFull: false },
  { x: 104, y: 190, r: 6, tone: 'text-mint', isFull: true },
  { x: 52, y: 232, r: 8, tone: 'text-sky', isFull: false },
  { x: 118, y: 54, r: 8, tone: 'text-sky', isFull: true },
  { x: 306, y: 26, r: 8, tone: 'text-rose', isFull: false },
  { x: 328, y: 112, r: 11, tone: 'text-mint', isFull: true },
  { x: 352, y: 176, r: 7, tone: 'text-sun', isFull: true },
  { x: 300, y: 208, r: 7, tone: 'text-sky', isFull: true },
  { x: 338, y: 250, r: 9, tone: 'text-rose', isFull: true },
  { x: 24, y: 60, r: 6, tone: 'text-mint', isFull: false },
  { x: 366, y: 44, r: 6, tone: 'text-sky', isFull: true },
] as const;

/** Bulles de fête, immobiles : elles restent seules quand les animations sont réduites. */
export function Confetti() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 390 280"
      className="absolute top-0 left-1/2 w-[390px] -translate-x-1/2"
    >
      {dots.map(({ x, y, r, tone, isFull }) => (
        <circle
          key={`${String(x)}-${String(y)}`}
          cx={x}
          cy={y}
          r={r}
          fill={isFull ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth={isFull ? 0 : 4}
          className={tone}
        />
      ))}
    </svg>
  );
}
