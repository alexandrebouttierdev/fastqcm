const paths = {
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  close: 'M6 6l12 12M18 6L6 18',
  minus: 'M6 12h12',
  flag: 'M6 21V4M6 5h11l-2.5 4L17 13H6',
  import: 'M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14',
  export: 'M12 15V4M7.5 8.5L12 4l4.5 4.5M5 20h14',
  play: 'M8.5 6v12l9.5-6z',
  duplicate: 'M9 9h11v11H9zM5 15H4V4h11v1',
  spark: 'M12 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
  sun: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19',
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z',
  sound: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9a4.5 4.5 0 0 1 0 6M18.5 6a8.5 8.5 0 0 1 0 12',
  muted: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16.5 9.5l5 5M21.5 9.5l-5 5',
  edit: 'M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z',
  trash: 'M4.5 7h15M9.5 7V4h5v3M6.5 7l1 13h9l1-13',
  plus: 'M12 5v14M5 12h14',
  copy: 'M7 7h.01M17 7h.01M7 17h.01M17 17h.01',
} as const;

const thickness: Partial<Record<keyof typeof paths, number>> = { copy: 7, play: 4 };

export type IconName = keyof typeof paths;

/** Toujours décorative : le bouton ou le texte voisin porte le sens. */
export function Icon({ name, size = 22 }: { readonly name: IconName; readonly size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={name === 'play' ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={thickness[name] ?? 3}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d={paths[name]} />
    </svg>
  );
}
