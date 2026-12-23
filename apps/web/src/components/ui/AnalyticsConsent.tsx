import { useState } from 'react';
import { isAnalyticsOn, setAnalyticsOn, startAnalytics } from '@/lib/analytics';

/** Accord facultatif, désactivé par défaut et retirable au même endroit (ADR-0023). */
export function AnalyticsConsent({ onError }: { readonly onError: (error: unknown) => void }) {
  const [isOn, setIsOn] = useState(isAnalyticsOn);

  return (
    <div>
      <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          checked={isOn}
          onChange={({ target }) => {
            setAnalyticsOn(target.checked);
            setIsOn(target.checked);
            startAnalytics().catch(onError);
          }}
          className="size-5 shrink-0 accent-cobalt"
        />
        Autoriser les statistiques de visite
      </label>
      <details>
        <summary className="flex min-h-6 w-fit cursor-pointer items-center font-bold text-ink underline underline-offset-4">
          Ce qui est envoyé
        </summary>
        <p className="mt-1 max-w-prose">
          Vercel, qui héberge FastQcm, reçoit la date, la page ouverte, le site d’où vous venez,
          votre localisation approximative, votre appareil et votre navigateur. Aucun cookie n’est
          déposé, et vos QCM et vos réponses ne sont jamais envoyés.
        </p>
      </details>
    </div>
  );
}
