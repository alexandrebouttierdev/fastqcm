export type Theme = 'light' | 'dark';

/** Même clé que le script d'index.html, qui applique le choix avant le premier affichage. */
const STORAGE_KEY = 'fastqcm-theme';

/** Thème affiché : le choix de l'utilisateur, sinon celui de l'appareil. */
export function readTheme(): Theme {
  const { theme } = document.documentElement.dataset;
  if (theme === 'light' || theme === 'dark') {
    return theme;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function saveTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Stockage refusé par le navigateur : le choix vaut jusqu'à la fermeture de la page.
  }
}
