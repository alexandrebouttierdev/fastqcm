# ADR-0022 — Publication sur Vercel

- Statut : accepté
- Date : 2026-12-23

## Contexte

L'ADR-0015 publie la PWA sur GitHub Pages, sous `/fastqcm/`. Le projet est désormais aussi relié à Vercel, qui sert le site à la racine de son domaine. Sans réglage, la page s'y chargeait mais ses fichiers étaient introuvables.

## Décision

1. **Réglages dans le dépôt.** Le « Root Directory » du projet Vercel est `apps/web`. `apps/web/vercel.json` y fixe la commande de build et le dossier publié ; l'installation garde la commande par défaut de Vercel.
2. **Chemin.** Seul le build de Vercel reçoit `--base=/`. Le développement, les tests de la CI et GitHub Pages gardent `/fastqcm/`.
3. **Adresse officielle.** https://fastqcm.vercel.app/ est l'adresse à partager. L'adresse canonique, l'aperçu des liens et les données structurées la désignent, y compris sur la copie de GitHub Pages, qui reste publiée.

Le domaine `fastqcm.vercel.app` n'est pas partagé avec d'autres projets, contrairement à celui de GitHub Pages : aucun autre site ne peut lire les données locales.

## Conséquences

- Vercel publie chaque push sur `main` sans attendre la CI, contrairement à GitHub Pages.
- Les séries et les parties sont liées à l'adresse : elles ne passent pas d'un site à l'autre.
- Pour changer de site, il faut exporter ses séries puis les importer ; les parties jouées ne suivent pas.

À arbitrer : l'arrêt ou la redirection de la copie sur GitHub Pages, et l'attente de la CI avant la publication sur Vercel.
