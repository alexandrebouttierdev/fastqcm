# ADR-0015 — Publication sur GitHub Pages

- Statut : accepté, complété par l'[ADR-0022](ADR-0022-publication-sur-vercel.md) : l'adresse officielle est désormais celle de Vercel
- Date : 2026-12-22

## Contexte

Vercel était prévu mais n'a jamais été configuré. L'application est entièrement statique et utilisable sans compte (ADR-0013).

## Décision

La PWA est publiée sur GitHub Pages, à l'adresse https://alexandrebouttierdev.github.io/fastqcm/. Cette décision remplace Vercel.

Chaque push sur `main` publie le site si tous les contrôles de la CI réussissent. Les fichiers publiés sont ceux que les tests de la PWA viennent de vérifier.

Le chemin `/fastqcm/` est fixé dans `apps/web/vite.config.ts`, y compris en développement. Le manifeste et le service worker en déduisent leur périmètre.

## Conséquences

- GitHub Pages ne permet pas de définir des en-têtes HTTP : une politique de sécurité du contenu devra passer par une balise `meta`.
- Il n'offre ni staging ni aperçu par Pull Request. Ces environnements et le déploiement progressif restent à arbitrer.
- Il n'existe pas de redirection côté serveur : le choix du routeur devra en tenir compte.
- Le navigateur regroupe le stockage par domaine. Les autres sites publiés sous `alexandrebouttierdev.github.io` peuvent donc techniquement lire les données locales de FastQcm. Un domaine dédié supprimerait ce partage.
- Changer d'adresse ferait perdre l'accès aux données locales existantes : un domaine dédié est à choisir avant d'avoir des utilisateurs.
