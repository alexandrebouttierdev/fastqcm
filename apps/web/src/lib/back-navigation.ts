type BackHandler = () => void;

/** Écrans ouverts au-dessus de l'accueil, du plus ancien au plus récent. */
const handlers: BackHandler[] = [];
const SCREEN_STATE = { fastqcm: 'screen' };
let isRemovingEntry = false;

/**
 * Relie le bouton Retour du navigateur ou du téléphone aux écrans, qui n'ont pas d'adresse propre.
 * L'historique contient une entrée de plus tant qu'un écran est ouvert : Retour la consomme au lieu
 * de quitter l'application (ADR-0025).
 */
export function installBackNavigation(): () => void {
  isRemovingEntry = false;
  // Le navigateur replacerait sinon la page au défilement de l'écran précédent.
  history.scrollRestoration = 'manual';
  const handlePopState = () => {
    if (isRemovingEntry) {
      isRemovingEntry = false;
    } else if (!isOnScreenEntry()) {
      handlers.at(-1)?.();
    }
    scheduleSync();
  };
  window.addEventListener('popstate', handlePopState);
  // Page rechargée pendant une partie : l'entrée est restée, pas l'écran.
  scheduleSync();
  return () => {
    window.removeEventListener('popstate', handlePopState);
  };
}

/** Déclare un écran ouvert. La fonction renvoyée est à appeler à sa fermeture. */
export function registerBackHandler(handler: BackHandler): () => void {
  handlers.push(handler);
  scheduleSync();
  return () => {
    handlers.splice(handlers.lastIndexOf(handler), 1);
    scheduleSync();
  };
}

/** Après l'affichage : passer d'un écran à l'autre ne touche pas à l'historique. */
function scheduleSync() {
  setTimeout(syncHistory);
}

function syncHistory() {
  if (isRemovingEntry) {
    return;
  }
  if (handlers.length > 0 && !isOnScreenEntry()) {
    history.pushState(SCREEN_STATE, '');
  } else if (handlers.length === 0 && isOnScreenEntry()) {
    isRemovingEntry = true;
    history.back();
  }
}

function isOnScreenEntry(): boolean {
  const state: unknown = history.state;
  return typeof state === 'object' && state !== null && 'fastqcm' in state;
}
