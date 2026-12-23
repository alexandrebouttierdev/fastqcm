# ADR-0014 — Bibliothèque locale

- Statut : accepté
- Date : 2026-12-22

## Contexte

Thèmes, sous-thèmes et séries doivent être enregistrés dans le navigateur, avec ou sans compte (ADR-0013). Le format local et plusieurs règles d'import et d'organisation n'étaient pas définis.

## Décision

1. **Format.** Une version de série est enregistrée d'un seul bloc, questions et réponses comprises. Sa description (titre, difficulté, nombre de questions, empreinte) est dans une table séparée. Le modèle PostgreSQL reste normalisé.
2. **Destination.** Un import exige un sous-thème, existant ou créé à cette occasion. Il n'existe pas de thème par défaut.
3. **État.** Confirmer l'aperçu d'un import vaut validation pédagogique : la série est aussitôt jouable.
4. **Remplacer.** Une nouvelle version est créée au même endroit et l'ancienne est conservée. Une série archivée est restaurée.
5. **Doublons.** Exact : ignorer ou copier. Conflit d'identité : ignorer, remplacer ou copier. Potentiel : signalé, puis ignorer ou ajouter. Seules les versions courantes sont comparées.
6. **Noms.** Deux thèmes, ou deux sous-thèmes d'un même thème, ne portent pas le même nom, sans tenir compte des majuscules. Un élément archivé garde son nom, pour pouvoir être restauré. Deux séries peuvent avoir le même titre.
7. **Archivage.** Archiver un élément masque son contenu sans le modifier. Rien ne peut être créé ou déplacé dans une destination masquée.

`packages/application` contient les cas d'usage et les interfaces de stockage ; `packages/data` les met en œuvre. Chaque cas d'usage s'exécute dans une seule transaction : en cas d'échec, rien n'est enregistré. Un aperçu devenu obsolète est refusé.

## Alternatives écartées

- Une table locale par type d'élément, comme dans PostgreSQL : pour 250 questions à 4 réponses, 30 ms en écriture et 40 ms en lecture dans Chromium, contre 2 ms et 1,4 ms.
- Index unique sur les noms : bloquerait la synchronisation de deux appareils ayant créé le même nom hors ligne.

## Conséquences

Une version locale n'a pas de statut : elle est courante ou remplacée. Les brouillons du Builder ajouteront une version du schéma local.

L'empreinte est enregistrée : changer la comparaison canonique impose de la recalculer.

La file de synchronisation sera ajoutée aux mêmes transactions pour les comptes. À spécifier : deux noms identiques créés sur deux appareils, la suppression définitive de thèmes et leur fusion.
