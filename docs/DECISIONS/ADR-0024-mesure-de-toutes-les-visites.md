# ADR-0024 — Mesure de toutes les visites

- Statut : accepté, remplace l'[ADR-0023](ADR-0023-statistiques-de-visite.md)
- Date : 2026-12-23

## Contexte

L'ADR-0023 ne comptait que les personnes ayant coché une case. Ces chiffres ne reflétaient pas la fréquentation du site.

## Décision

1. **Toutes les visites.** Vercel Web Analytics est chargé à chaque ouverture du site Vercel, sans demande d'accord ni réglage dans l'application. Cette décision de l'auteur du projet modifie le § 15 du cahier des charges.
2. **Contenu envoyé.** Uniquement l'ouverture de la page, sans les paramètres de son adresse. Vercel y associe la date, le site d'origine, une localisation approximative, l'appareil et le navigateur, sans cookie. Ni série, ni réponse, ni résultat n'est envoyé.
3. **Site concerné.** Vercel seulement : son build définit `VITE_VERCEL_ANALYTICS=on` dans `apps/web/vercel.json`.

## Conséquences

- Un bloqueur de publicité ou une ouverture hors ligne empêche la mesure.
- La conformité de cette mesure au RGPD, dont l'information des visiteurs, n'a pas été vérifiée.
