import { useState } from 'react';
import { readTheme, saveTheme } from '@/lib/theme';
import { IconButton } from './IconButton';

export function ThemeToggle() {
  const [theme, setTheme] = useState(readTheme);
  const next = theme === 'dark' ? 'light' : 'dark';

  return (
    <IconButton
      icon={next === 'dark' ? 'moon' : 'sun'}
      label={next === 'dark' ? 'Passer en mode sombre' : 'Passer en mode clair'}
      onClick={() => {
        saveTheme(next);
        setTheme(next);
      }}
    />
  );
}
