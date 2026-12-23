# ADR-0018 — Import guidé et demande à une IA externe

- Statut : accepté
- Date : 2026-12-23

## Contexte

Le cahier des charges prévoit un générateur de demandes pour une IA externe, sans API intégrée. Les anciennes règles renvoyaient à un schéma que l'IA ne recevait pas et ne disaient pas comment former les identifiants.

## Décision

1. **Deux chemins.** « Importer / Créer » propose de choisir un fichier `.json` ou de créer un QCM avec une IA.
2. **Une seule source.** La demande copiée contient le sujet, les réglages, puis `docs/regles_prompt.md` en entier. Ce fichier est inclus dans l'application, donc disponible hors ligne, et publié à `/fastqcm/regles_prompt.md`.
3. **Identité fournie.** L'application écrit le `series_id` et la date dans la demande. Les autres identifiants en dérivent selon une règle simple. Sans cela, une IA recopierait ceux du modèle et deux QCM seraient confondus.
4. **Retour.** La demande réclame un fichier `qcm.json`, ou un bloc de code si l'IA ne crée pas de fichiers. L'écran propose d'abord de choisir ce fichier, puis de coller la réponse. Pour une réponse collée, le texte autour du JSON est ignoré. Le JSON n'est jamais corrigé.
5. **Erreurs.** Une série refusée propose un message à renvoyer à l'IA, avec l'emplacement de chaque erreur.
6. **Relecture.** L'aperçu montre les questions et leurs bonnes réponses, puisque la confirmation vaut validation pédagogique (ADR-0014).

Quand la demande ne précise rien, les règles proposent : questions dans l'ordre, réponses mélangées, explications affichées, seuil de réussite de 50 %, un point par question et aucune pénalité. Ces valeurs concernent les QCM écrits par une IA ; elles ne changent ni le contrat JSON ni les futurs réglages du Builder.

## Alternatives écartées

- Appeler une IA depuis l'application : exclu par le cahier des charges.
- Joindre le JSON Schema à la demande : plus long, et moins clair pour une IA qu'un modèle commenté.
- Remplacer les identifiants à l'import : ce serait une correction automatique, interdite par le contrat.
- Ouvrir directement un service d'IA : favoriserait un fournisseur.

## Conséquences

- Des tests vérifient que le modèle des règles s'importe sans erreur ni avertissement, et que ses limites sont celles du contrat.
- Modifier `regles_prompt.md` change la demande à la prochaine version publiée.
- La qualité du QCM dépend de l'IA choisie. Au-delà de 20 questions, l'écran prévient que la réponse risque d'être coupée.

À spécifier : le mode avancé du générateur, avec les réglages du Builder.
