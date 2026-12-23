# Contrat JSON officiel des séries FastQcm

- Version du format : **1**
- Encodage : UTF-8
- Contenu : JSON strict, texte brut uniquement
- Schéma machine : [../schemas/qcm-series.v1.schema.json](../schemas/qcm-series.v1.schema.json)
- Statut : **contrat canonique v1**

Ce contrat est utilisé pour l'import/export d'une série. Il ne contient ni données de compte, ni tentatives, ni progression, ni XP, ni statistiques personnelles.

## 1. Structure canonique

Le document racine contient :
- `schema_version` : entier égal à `1`.
- `series_id` : identité d'échange stable de la série exportée.
- `exported_at` : date ISO 8601 UTC de génération.
- `series` : métadonnées, paramètres et questions.

Exemple complet :

```json
{
  "schema_version": 1,
  "series_id": "d6f09f9d-cd89-4d3b-8b2f-4d1f87b2c8a1",
  "exported_at": "2026-12-19T12:00:00.000Z",
  "series": {
    "title": "Les réseaux IP",
    "description": "Notions fondamentales IPv4.",
    "difficulty": "easy",
    "settings": {
      "question_order": "shuffled",
      "answer_order": "shuffled",
      "timer": {
        "mode": "per_question",
        "seconds": 30
      },
      "show_explanations": true,
      "pass_threshold": 70,
      "category_selection_mode": "free"
    },
    "categories": [
      { "id": "c0f1b1b8-3f5b-4c7e-9c2a-0f7a5a9c1e11", "name": "Adressage" }
    ],
    "questions": [
      {
        "id": "fd65b6ad-7d82-4bb5-b12f-2ac0f66a2c01",
        "type": "single_choice",
        "text": "Combien de bits contient une adresse IPv4 ?",
        "answers": [
          { "id": "7ef0b3e1-9c56-4d76-a2a5-04b4b1e3d001", "text": "32", "is_correct": true },
          { "id": "7ef0b3e1-9c56-4d76-a2a5-04b4b1e3d002", "text": "64", "is_correct": false }
        ],
        "explanation": "Une adresse IPv4 est codée sur 32 bits.",
        "category_ids": ["c0f1b1b8-3f5b-4c7e-9c2a-0f7a5a9c1e11"],
        "is_difficult": false,
        "scoring": {
          "points": 1,
          "penalty_per_wrong_selection": 0
        }
      }
    ]
  }
}
```

## 2. Types et règles des questions

Valeurs autorisées :
- `single_choice` : une seule réponse correcte exactement.
- `multiple_choice` : au moins une réponse correcte et au moins une réponse incorrecte.
- `true_false` : exactement deux réponses dans cet ordre : `Vrai`, puis `Faux`; une seule est correcte.

Chaque question possède 2 à 8 réponses. Texte question : 1 à 2 000 caractères ; réponse : 1 à 1 000 caractères ; explication facultative : maximum 5 000 caractères.

Les identifiants de série, question, réponse et catégorie sont des UUID d'échange (`exchange_id` dans DATABASE.md), distincts des clés techniques de la base. Ils restent stables lors d'un export/import fidèle et d'une version à l'autre. Tout UUID bien formé est accepté et la casse n'est pas significative. Lors d'un import comme copie, l'application génère de nouveaux UUID pour toutes les entités importées et remappe les références.

Les catégories sont facultatives, multiples et définies dans la série. `category_ids` ne peut référencer qu'une catégorie présente dans `series.categories`. Une question peut ne référencer aucune catégorie.

## 3. Paramètres de série

- `difficulty` : `easy`, `medium`, `hard`.
- `question_order` et `answer_order` : `fixed` ou `shuffled`.
- `timer.mode` : `none`, `per_question`, `whole_series`.
- `timer.seconds` : absent si `none`, obligatoire sinon ; entier de 1 à 86 400 secondes.
- `show_explanations` : booléen.
- `pass_threshold` : pourcentage de 0 à 100, deux décimales au maximum.
- `category_selection_mode` : `free`, `configured`, `balanced`.

Les réglages temporaires d'une partie (nombre de questions, filtres, durée temporaire) ne modifient pas ce contrat ni les paramètres persistants de la série. Les paramètres de répartition par catégorie sont propres à une session et ne sont donc pas exportés dans la version 1.

## 4. Barème normatif v1

Chaque question possède :
- `points` : points attribués, de 0,01 à 1 000, deux décimales au maximum, défaut 1.
- `penalty_per_wrong_selection` : pénalité par réponse incorrecte sélectionnée, nombre positif ou nul, deux décimales au maximum, défaut 0.

Pour une question à réponse unique ou Vrai/Faux :
- réponse correcte : `points` ;
- réponse incorrecte ou non répondue : 0. La pénalité est sans effet, puisque le score d'une question n'est jamais négatif ; le Builder ne la propose donc pas pour ces types.

Pour une question à réponses multiples :
- soit `C` l'ensemble des bonnes réponses et `S` l'ensemble des réponses sélectionnées ;
- `correct_selected = |C ∩ S|` ;
- `wrong_selected = |S \ C|` ;
- `raw = points × (correct_selected / |C|) − penalty_per_wrong_selection × wrong_selected` ;
- score attribué à la question : `max(0, raw)`.

Une réponse multiple non répondue vaut 0. Le score n'est jamais négatif à l'échelle d'une question. Le score total est la somme des scores des questions ; le pourcentage est `score_total / score_maximal × 100`, arrondi à deux décimales pour affichage. Le score maximal correspond à la somme des `points` de toutes les questions sélectionnées pour la tentative. Le seuil de réussite est atteint lorsque le pourcentage non arrondi est supérieur ou égal à `pass_threshold`.

Les règles de calcul sont implémentées dans le moteur métier indépendant de React et couvertes par des tests unitaires et property-based.

## 5. Limites normatives

| Élément | Limite |
|---|---:|
| Fichier | 10 Mo maximum, soit 10 000 000 octets |
| Questions par série | 1 à 250 pour une série jouable |
| Réponses par question | 2 à 8 |
| Texte question | 2 000 caractères |
| Texte réponse | 1 000 caractères |
| Explication | 5 000 caractères |
| Titre | 120 caractères |
| Description | 2 000 caractères |
| Nom catégorie | 60 caractères |
| Points par question | 0,01 à 1 000, deux décimales |
| Pénalité | 0 à 999 999,99, deux décimales |
| Seuil de réussite | 0 à 100, deux décimales |

Le Builder peut conserver un brouillon incomplet. Ces contraintes s'appliquent au contrat d'échange et à la validation d'une série jouable.

## 6. Propriétés inconnues et validation

Le JSON Schema v1 utilise `additionalProperties: false` à chaque niveau. Une propriété inconnue entraîne une erreur de validation ; elle n'est jamais ignorée silencieusement.

Invariants métier bloquants, que le JSON Schema ne vérifie pas :
- chaque identifiant de question, de réponse et de catégorie est unique dans le document ;
- `category_ids` ne référence que des catégories de la série ;
- deux catégories n'ont pas le même nom, par comparaison exacte après normalisation Unicode NFC ;
- le titre, les questions, les réponses et les noms de catégories ne sont pas composés uniquement d'espaces ;
- les valeurs numériques respectent les bornes et les deux décimales du § 5 ;
- `exported_at` est exprimé en UTC et se termine par `Z` ;
- aucun texte ne contient de caractère nul ni de demi-caractère Unicode isolé.

Un document conforme au JSON Schema peut donc être refusé. Le contrôle des décimales n'utilise pas `multipleOf`, qui refuse à tort des valeurs comme 0,07.

L'import suit cet ordre :
1. Vérifier extension, taille maximale et encodage UTF-8.
2. Parser comme JSON sans exécuter de contenu.
3. Lire `schema_version`.
4. Refuser les versions futures ou inconnues.
5. Valider avec le schéma exact de la version source.
6. Migrer de façon déterministe vers la version courante si nécessaire.
7. Valider le résultat avec le schéma courant et les invariants métier.
8. Détecter les doublons.
9. Afficher une prévisualisation et un rapport.
10. Enregistrer uniquement après confirmation explicite.

Une réponse d'IA peut être collée au lieu de choisir un fichier. Le texte placé avant la première accolade et après la dernière est alors ignoré, puis l'import suit les étapes 2 à 10 ([ADR-0018](DECISIONS/ADR-0018-import-guide-et-demande-ia.md)).

Aucune correction automatique. Une erreur bloquante empêche l'import. Les avertissements n'altèrent pas les données. Ils signalent une pénalité sans effet, sur une question à réponse unique ou Vrai/Faux, et une catégorie inutilisée.

Limite connue : si une clé est répétée dans un même objet JSON, seule sa dernière valeur est lue, sans signalement.

## 7. Doublons

- Même `series_id` et contenu canonique identique : doublon exact.
- Même `series_id` et contenu différent : conflit d'identité ; choix explicite ignorer, remplacer ou importer comme copie. Remplacer crée une nouvelle version et conserve l'ancienne.
- Identifiant différent et contenu identique/similaire : doublon potentiel, présenté à l'utilisateur sans fusion automatique.

La comparaison de contenu ignore uniquement `exported_at` et les différences d'espacement JSON. Les textes, paramètres, ordre, catégories, identifiants et barèmes sont comparés exactement après normalisation Unicode NFC. La comparaison approximative n'est qu'un signal d'alerte, jamais une décision automatique ; elle n'est pas encore mise en œuvre et sa règle reste **à spécifier**. Seul un contenu identique hors identifiants est signalé comme doublon potentiel.

Importer comme copie crée de nouveaux UUID pour la série, les questions, les réponses et catégories, et reconstruit toutes les références.

## 8. Versionnement et migrations

- Le numéro `schema_version` est obligatoire.
- Une version publiée est immuable.
- Une modification incompatible crée une nouvelle version majeure du contrat.
- Chaque version dispose de son JSON Schema, validateur Zod, migration déterministe, fixtures valides/invalides et tests.
- La migration fournit un rapport : version source/cible, transformations effectuées, avertissements et erreurs.
- Aucune perte de données silencieuse ; migration impossible = import bloqué.
- Les anciennes versions supportées sont migrées automatiquement, avec rapport consultable avant confirmation.

Le format officiel, les schémas et les fixtures sont versionnés dans GitHub. Le générateur de prompts s'appuie sur `regles_prompt.md`, qui doit produire des documents conformes à ce contrat. Des tests vérifient son modèle et ses limites (`packages/json-contract/src/prompt-rules.test.ts`).

## 9. Export

L'export de série inclut uniquement les champs du contrat ci-dessus. Il exclut :
- identifiant du compte et données de profil ;
- tentatives, réponses données et historique ;
- XP, progression et records ;
- données de synchronisation, jetons et journaux ;
- informations privées d'autres utilisateurs.

L'export RGPD complet est un flux distinct et ne réutilise pas le format d'export d'une série.

## 10. Artefacts d'implémentation

- `schemas/qcm-series.v1.schema.json` : schéma JSON normatif.
- `packages/json-contract` : types TypeScript, validateurs Zod, lecture, comparaison, copie et export. Les migrations seront ajoutées avec la version 2.
- `packages/json-contract/fixtures` : exemples valides et invalides.
- Tests de validation, import/export aller-retour, migrations, doublons et limites.
