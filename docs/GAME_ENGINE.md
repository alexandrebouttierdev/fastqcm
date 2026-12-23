# Moteur métier QCM et règles de jeu

## 1. Responsabilité

Moteur TypeScript pur, indépendant de React, DOM, Phaser et Supabase. Testable sans navigateur. Phaser ne gère que le visuel ; les vues ne contiennent aucune règle métier.

## 2. Types et paramètres

Types : réponse unique, réponses multiples, Vrai/Faux. Une question possède identifiant stable, texte, réponses, bonnes réponses, explication, catégories, étiquette question difficile et règles de score.

Paramètres persistants : ordre/mélange questions et réponses, chrono, explications, seuil, barème, catégories et répartition. Paramètres temporaires : nombre, mélange, activation chrono, filtres et répartition. Ils ne modifient jamais la série source.

## 3. Modes

- **Classique** : une question à la fois. Une réponse validée est définitive, une question passée reste sans réponse et la correction vient à la fin. Le chronomètre de la série n'est pas appliqué ([ADR-0016](DECISIONS/ADR-0016-mode-classique.md)).
- **Examen** : navigation libre ; chaque réponse est enregistrée aussitôt et reste modifiable jusqu'à la remise confirmée ; correction à la fin ([ADR-0017](DECISIONS/ADR-0017-modes-examen-et-entrainement.md)).
- **Entraînement** : comme en classique, avec la correction dès la validation ; explications selon configuration ([ADR-0017](DECISIONS/ADR-0017-modes-examen-et-entrainement.md)).
- **Chronométré** : limite par question ou session ; expiration traitée selon le mode. Non développé.
- **Survie** : fin après mauvaise réponse. Non développé.

## 4. États de tentative

| État | Persisté | Signification |
|---|---|---|
| `created` | Non | Partie en préparation, interne au moteur |
| `in_progress` | Oui | Partie en cours ; état conservé après une fermeture brutale, avec reprise possible |
| `paused` | Oui | Chronomètre suspendu par l'utilisateur |
| `completed` | Oui | Partie terminée, avec score final |
| `abandoned` | Oui | Abandon confirmé, affiché « Interrompue », sans score |

`completed` et `abandoned` sont définitifs. Les transitions autorisées sont définies dans `packages/domain/src/attempt`. Une série n'a qu'une partie en cours ou en pause.

## 5. Réponses et navigation

Réponse unique et Vrai/Faux : validation automatique. Réponses multiples : bouton Valider, sauf en examen où chaque choix est enregistré aussitôt. Navigation libre, retour et modification lorsque le mode l'autorise. Marquage « à revoir » et indicateurs répondu/non répondu/marquée.

Distinguer réponse sélectionnée et réponse définitivement validée dans l'état de session.

## 6. Chronomètres

Configuration par série et ajustement avant partie ; par question ou total. Pause suspend le chrono ; reprise restaure le temps. Persister le temps restant. Ne pas dépendre uniquement d'un intervalle UI : calculer le temps écoulé depuis horodatages et état de pause pour résister aux suspensions navigateur.

## 7. Score

Un point par défaut par question ; points et pénalités personnalisables ; seuil de réussite configurable.

Le barème normatif, y compris réponses partielles, arrondis, questions sans réponse et score maximal, est défini dans [JSON_SCHEMA.md § 4](JSON_SCHEMA.md). Il n'existe aucun bonus de score.

Chaque question est classée correcte, partielle, incorrecte ou sans réponse, selon l'[ADR-0012](DECISIONS/ADR-0012-moteur-de-score.md).

Le moteur retourne un détail par question, un total et la réussite ; aucun calcul dans les composants. La réussite ne se déduit pas du pourcentage affiché, qui est arrondi.

## 8. Sélection

Supporter toute la série ou N questions, ordre fixe/aléatoire, catégories, option questions sans catégorie, répartition libre/définie/équilibrée, types et quotas, favoris, collections et révision. Enregistrer sélection et ordre dans la tentative pour la reproductibilité.

## 9. Pause, reprise et abandon

Pause : suspendre chrono, persister réponses/progression/temps, autoriser sortie. La durée ne compte pas non plus le temps où l'application est masquée ([ADR-0025](DECISIONS/ADR-0025-navigation-clics-et-temps-affiche.md)). Reprise : restaurer état exact. Abandon : confirmation, passer la tentative à `abandoned` et la conserver, aucun score final.

## 10. XP et progression

XP par bonne réponse, bonus seuil, bonus record. Historiser avec clé d'idempotence pour éviter doubles attributions. Formule XP, niveaux, records et maîtrise à spécifier avant codage.

## 11. Rejouer

Rejouer réutilise la même version de série et crée une tentative indépendante, dans le même mode ([ADR-0025](DECISIONS/ADR-0025-navigation-clics-et-temps-affiche.md)).

## 12. Invariants et tests

- Une tentative référence une version immuable.
- Une question présentée appartient à cette version/snapshot.
- Une réponse choisie appartient à la question.
- Une validation ne s'applique pas deux fois.
- XP ne sont pas attribués en double.
- Une partie terminée n'est pas réécrite.
- Réglages temporaires ne modifient pas la série.
- Résultat déterministe pour même état, réponses et configuration.

Tester transitions, score, réponses multiples, timeout, pause/reprise, ordre aléatoire seedé, filtres, répartition, reprise, rejeu et idempotence XP.
