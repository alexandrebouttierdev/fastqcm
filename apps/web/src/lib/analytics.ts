import type { BeforeSendEvent } from '@vercel/analytics';

/** Compte l'ouverture de la page. Aucun événement personnalisé n'est envoyé (ADR-0024). */
export async function startAnalytics(): Promise<void> {
  const { inject } = await import('@vercel/analytics');
  inject({ mode: 'production', beforeSend: removeParameters });
}

export function removeParameters(event: BeforeSendEvent): BeforeSendEvent {
  const { origin, pathname } = new URL(event.url, window.location.origin);
  return { ...event, url: origin + pathname };
}
