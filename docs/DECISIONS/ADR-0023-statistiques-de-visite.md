# ADR-0023 — Statistiques de visite

- Statut : remplacé par l'[ADR-0024](ADR-0024-mesure-de-toutes-les-visites.md)
- Date : 2026-12-23

## Contexte

Le site est publié sur Vercel (ADR-0022), qui propose Web Analytics. Le cahier des charges (§ 15) n'admet que des statistiques anonymisées, facultatives, désactivées par défaut, avec accord explicite et retrait possible.

## Décision

1. **Accord.** Une case en bas de l'accueil, décochée par défaut, les active. La décocher arrête aussitôt les envois. Le choix est gardé sur l'appareil.
2. **Rien avant l'accord.** Ni le paquet `@vercel/analytics` ni le script de Vercel ne sont chargés sans accord.
3. **Contenu envoyé.** Uniquement l'ouverture d'une page, sans les paramètres de son adresse. Vercel y associe la date, le site d'origine, une localisation approximative, l'appareil et le navigateur. Aucun événement personnalisé n'est envoyé : ni série, ni réponse, ni résultat.
4. **Site concerné.** Vercel seulement. Son build définit `VITE_VERCEL_ANALYTICS=on` dans `apps/web/vercel.json`. Ailleurs, la case n'est pas affichée.

## Alternatives écartées

- Mesurer toutes les visites sans accord : contraire au cahier des charges.
- Ouvrir un bandeau à l'arrivée : gênant pour une option facultative.

## Conséquences

- Les chiffres ne couvrent que les personnes qui ont accepté : ils sous-estiment les visites.
- Web Analytics doit être activé dans le tableau de bord de Vercel. Sinon, le script est introuvable et rien n'est mesuré.
- Un bloqueur de publicité peut empêcher la mesure.
