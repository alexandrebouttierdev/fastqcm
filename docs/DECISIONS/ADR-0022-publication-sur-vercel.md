# ADR-0022 — Publication supplémentaire sur Vercel

- Statut : accepté
- Date : 2026-12-23

## Contexte

L'ADR-0015 publie la PWA sur GitHub Pages, sous `/fastqcm/`. Le projet est désormais aussi relié à Vercel, qui sert le site à la racine de son domaine. Sans réglage, la page s'y chargeait mais ses fichiers étaient introuvables.

## Décision

1. **Réglages dans le dépôt.** `vercel.json` fixe la commande de build et le dossier publié. Le « Root Directory » du projet Vercel reste vide : ce fichier est lu à la racine du dépôt.
2. **Version de pnpm.** Les commandes lancent la version exacte de `packageManager` avec `npx`, sans dépendre de celle que Vercel fournit (9 ou 10 pour ce format de lockfile).
3. **Chemin.** Seul le build de Vercel reçoit `--base=/`. Le développement, les tests de la CI et GitHub Pages gardent `/fastqcm/`.

GitHub Pages n'est pas remplacé.

## Conséquences

- Vercel publie chaque push sur `main` sans attendre la CI, contrairement à GitHub Pages.
- Les séries et les parties sont liées à l'adresse : elles ne passent pas d'un site à l'autre.
- L'adresse canonique et l'aperçu des liens désignent toujours GitHub Pages.

À arbitrer : l'adresse officielle, et le sort de l'autre.
