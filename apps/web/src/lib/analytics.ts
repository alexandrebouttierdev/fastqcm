import type { BeforeSendEvent } from '@vercel/analytics';

const STORAGE_KEY = 'fastqcm-analytics';
/** Ne sert que si le navigateur refuse le stockage. */
let isOnForThisPage = false;

/** Désactivées par défaut : seul un accord explicite les active (ADR-0023). */
export function isAnalyticsOn(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'on';
  } catch {
    return isOnForThisPage;
  }
}

export function setAnalyticsOn(value: boolean): void {
  isOnForThisPage = value;
  try {
    localStorage.setItem(STORAGE_KEY, value ? 'on' : 'off');
  } catch {
    // Stockage refusé par le navigateur : le choix vaut jusqu'à la fermeture de la page.
  }
}

/** Sans accord, ni le paquet ni le script de Vercel ne sont chargés. */
export async function startAnalytics(): Promise<void> {
  if (!isAnalyticsOn()) {
    return;
  }
  const { inject } = await import('@vercel/analytics');
  inject({ mode: 'production', beforeSend: filterEvent });
}

/** Contrôle l'accord à chaque envoi, pour qu'un retrait agisse sans recharger la page. */
export function filterEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  if (!isAnalyticsOn()) {
    return null;
  }
  const { origin, pathname } = new URL(event.url, window.location.origin);
  return { ...event, url: origin + pathname };
}
