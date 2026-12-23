# ADR-0021 — Suppression définitive d'une série

- Statut : accepté
- Date : 2026-12-23

## Contexte

L'ADR-0020 place les séries supprimées dans une corbeille, sans moyen de les effacer. Le sort des parties jouées restait à spécifier.

## Décision

1. **Depuis la corbeille seulement.** Une série visible ne peut pas être effacée directement. Une série restaurée entre-temps dans un autre onglet est refusée.
2. **Confirmation.** Un second écran annonce que les questions et les parties seront effacées, sans retour possible.
3. **Contenu effacé.** La série, toutes ses versions et toutes ses parties, terminées ou non, en une seule transaction : tout est effacé, ou rien.
4. **Contenu gardé.** Le thème, le sous-thème et les autres séries, y compris une copie de la série effacée.

## Alternatives écartées

- Garder les parties sans leur série : elles ne pourraient plus être relues ni corrigées.
- Vider la corbeille automatiquement après un délai : des données seraient perdues sans action de l'utilisateur.

## Conséquences

- Importer de nouveau le fichier crée une nouvelle série, sans ses anciennes parties.
- Une partie de cette série ouverte dans un autre onglet refuse l'action suivante.
- Les parties sont cherchées sans index : le schéma local ne change pas.

À spécifier : la suppression définitive d'un thème ou d'un sous-thème, la suppression en masse et, pour les comptes, sa synchronisation.
