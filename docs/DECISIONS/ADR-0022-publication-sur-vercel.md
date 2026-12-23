# ADR-0022 — Publication supplémentaire sur Vercel

- Statut : accepté
- Date : 2026-12-23

## Contexte

L'ADR-0015 publie la PWA sur GitHub Pages, sous `/fastqcm/`. Le projet est désormais aussi relié à Vercel, qui sert le site à la racine de son domaine. Sans réglage, la page s'y chargeait mais ses fichiers étaient introuvables.

## Décision

1. **Réglages dans le dépôt.** Le « Root Directory » du projet Vercel est `apps/web`. `apps/web/vercel.json` y fixe la commande de build et le dossier publié ; l'installation garde la commande par défaut de Vercel.
2. **Chemin.** Seul le build de Vercel reçoit `--base=/`. Le développement, les tests de la CI et GitHub Pages gardent `/fastqcm/`.

GitHub Pages n'est pas remplacé.

## Conséquences

- Vercel publie chaque push sur `main` sans attendre la CI, contrairement à GitHub Pages.
- Les séries et les parties sont liées à l'adresse : elles ne passent pas d'un site à l'autre.
- L'adresse canonique et l'aperçu des liens désignent toujours GitHub Pages.

À arbitrer : l'adresse officielle, et le sort de l'autre.
