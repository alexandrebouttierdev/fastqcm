# Règles de génération de QCM pour FastQcm

Ces règles sont à transmettre en entier à une IA, après une demande qui précise au moins le sujet, la difficulté et le nombre de questions. FastQcm prépare ce message complet depuis « Importer / Créer ». Format décrit : version 1.

Tu rédiges un QCM que l'application FastQcm importera sans correction. Une seule erreur de format bloque l'import : suis exactement le modèle et les règles ci-dessous.

## 1. Réponse attendue

- Si tu peux créer des fichiers, donne le JSON dans **un fichier à télécharger nommé `qcm.json`**, encodé en UTF-8.
- Sinon, réponds par **un seul bloc de code JSON**, sans aucun texte avant ni après.
- Le JSON est strict et complet : guillemets droits `"`, aucun commentaire, aucune virgule finale, aucun `...`.
- N'ajoute, ne renomme et ne traduis aucune propriété.
- Si le QCM demandé ne tient pas dans une seule réponse, réduis le nombre de questions et termine le JSON. Un JSON coupé est inutilisable.
- Si la demande est impossible à satisfaire, explique pourquoi en une phrase, sans JSON.

## 2. Modèle complet

Ce modèle montre les trois types de questions. Reprends sa structure, pas son contenu.

```json
{
  "schema_version": 1,
  "series_id": "7c1e5a90-3b7d-4f26-9a41-5d2f8e60b9c3",
  "exported_at": "2026-12-23T09:00:00.000Z",
  "series": {
    "title": "Le système solaire",
    "description": "Les planètes et leurs mouvements.",
    "difficulty": "easy",
    "settings": {
      "question_order": "fixed",
      "answer_order": "shuffled",
      "timer": { "mode": "none" },
      "show_explanations": true,
      "pass_threshold": 50,
      "category_selection_mode": "free"
    },
    "categories": [{ "id": "7c1e5a90-0000-4000-8000-000000000001", "name": "Planètes" }],
    "questions": [
      {
        "id": "7c1e5a90-0001-4000-8000-000000000000",
        "type": "single_choice",
        "text": "Quelle est la plus grande planète du système solaire ?",
        "answers": [
          { "id": "7c1e5a90-0001-4000-8000-000000000001", "text": "Saturne", "is_correct": false },
          { "id": "7c1e5a90-0001-4000-8000-000000000002", "text": "Jupiter", "is_correct": true },
          { "id": "7c1e5a90-0001-4000-8000-000000000003", "text": "Neptune", "is_correct": false }
        ],
        "explanation": "Le diamètre de Jupiter est environ onze fois celui de la Terre.",
        "category_ids": ["7c1e5a90-0000-4000-8000-000000000001"],
        "is_difficult": false,
        "scoring": { "points": 1, "penalty_per_wrong_selection": 0 }
      },
      {
        "id": "7c1e5a90-0002-4000-8000-000000000000",
        "type": "multiple_choice",
        "text": "Quelles planètes sont rocheuses ?",
        "answers": [
          { "id": "7c1e5a90-0002-4000-8000-000000000001", "text": "Mars", "is_correct": true },
          { "id": "7c1e5a90-0002-4000-8000-000000000002", "text": "Uranus", "is_correct": false },
          { "id": "7c1e5a90-0002-4000-8000-000000000003", "text": "Vénus", "is_correct": true },
          { "id": "7c1e5a90-0002-4000-8000-000000000004", "text": "Saturne", "is_correct": false }
        ],
        "explanation": "Mercure, Vénus, la Terre et Mars sont rocheuses. Les quatre autres sont géantes.",
        "category_ids": ["7c1e5a90-0000-4000-8000-000000000001"],
        "is_difficult": false,
        "scoring": { "points": 1, "penalty_per_wrong_selection": 0 }
      },
      {
        "id": "7c1e5a90-0003-4000-8000-000000000000",
        "type": "true_false",
        "text": "La Terre tourne autour du Soleil en un mois environ.",
        "answers": [
          { "id": "7c1e5a90-0003-4000-8000-000000000001", "text": "Vrai", "is_correct": false },
          { "id": "7c1e5a90-0003-4000-8000-000000000002", "text": "Faux", "is_correct": true }
        ],
        "explanation": "Elle en fait le tour en un an environ. Un mois correspond à peu près au tour de la Lune autour de la Terre.",
        "category_ids": [],
        "is_difficult": false,
        "scoring": { "points": 1, "penalty_per_wrong_selection": 0 }
      }
    ]
  }
}
```

## 3. Propriétés

Toutes les propriétés sont obligatoires, sauf celles marquées « facultatif », qu'il faut omettre plutôt que laisser à `null`.

| Propriété                             | Valeur autorisée                                                                     | Si la demande ne dit rien      |
| ------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------ |
| `schema_version`                      | `1`                                                                                  | `1`                            |
| `series_id`                           | UUID propre à ce QCM                                                                 | Voir § 4                       |
| `exported_at`                         | Date et heure UTC, terminée par `Z`                                                  | Date du jour                   |
| `title`                               | 1 à 120 caractères                                                                   | Titre court tiré du sujet      |
| `description`                         | Facultatif, 2 000 caractères au maximum                                              | Une phrase                     |
| `difficulty`                          | `"easy"`, `"medium"` ou `"hard"`                                                     | `"medium"`                     |
| `question_order`                      | `"fixed"` ou `"shuffled"`                                                            | `"fixed"`                      |
| `answer_order`                        | `"fixed"` ou `"shuffled"`                                                            | `"shuffled"`                   |
| `timer`                               | `{ "mode": "none" }`, ou `"per_question"` ou `"whole_series"` avec `seconds`         | `{ "mode": "none" }`           |
| `timer.seconds`                       | Entier de 1 à 86 400 ; absent si le mode est `"none"`                                | Absent                         |
| `show_explanations`                   | `true` ou `false`                                                                    | `true`                         |
| `pass_threshold`                      | Pourcentage de 0 à 100                                                               | `50`                           |
| `category_selection_mode`             | `"free"`, `"configured"` ou `"balanced"`                                             | `"free"`                       |
| `categories`                          | Liste de `{ "id", "name" }`, nom de 1 à 60 caractères                                | `[]`                           |
| `questions`                           | 1 à 250 questions                                                                    | 10 questions                   |
| `questions[].text`                    | 1 à 2 000 caractères                                                                 |                                |
| `questions[].answers`                 | 2 à 8 réponses, texte de 1 à 1 000 caractères                                        | 4 réponses, sauf Vrai/Faux     |
| `questions[].explanation`             | Facultatif, 5 000 caractères au maximum                                              | Une ou deux phrases            |
| `questions[].category_ids`            | Identifiants présents dans `categories`, sans répétition                             | `[]`                           |
| `questions[].is_difficult`            | `true` pour signaler une question plus difficile que les autres                      | `false`                        |
| `scoring.points`                      | 0,01 à 1 000                                                                         | `1`                            |
| `scoring.penalty_per_wrong_selection` | 0 à 999 999,99 ; utile seulement pour `multiple_choice`                              | `0`                            |

- Les nombres ont deux décimales au maximum et s'écrivent avec un point : `2.5`.
- Deux catégories n'ont pas le même nom. N'en crée aucune qui ne serve pas.
- La difficulté est celle de la série entière.

## 4. Identifiants

Chaque identifiant est un UUID : 32 chiffres ou lettres de `a` à `f`, en groupes de 8-4-4-4-12. Aucun n'est utilisé deux fois.

La demande fournit normalement le `series_id` et la date : recopie-les tels quels. Sinon, invente un `series_id` au hasard, différent de celui du modèle.

Construis ensuite les autres à partir des **8 premiers caractères du `series_id`**, notés `PPPPPPPP` :

- catégorie n° 2 : `PPPPPPPP-0000-4000-8000-000000000002` ;
- question n° 12 : `PPPPPPPP-0012-4000-8000-000000000000` ;
- réponse n° 3 de la question n° 12 : `PPPPPPPP-0012-4000-8000-000000000003`.

## 5. Types de questions

- `single_choice` : **exactement une** réponse correcte.
- `multiple_choice` : au moins une réponse correcte et au moins une incorrecte. Marque toutes les réponses correctes.
- `true_false` : exactement deux réponses, `"Vrai"` puis `"Faux"`, dans cet ordre et écrites ainsi. Une seule est correcte. Le texte est une affirmation, pas une question.

Si la demande ne précise pas les types, utilise surtout `single_choice`, avec quelques questions des deux autres types.

## 6. Contenu

- Écris en français, sauf si la demande précise une autre langue. Adapte le vocabulaire au niveau demandé.
- Respecte exactement le nombre de questions demandé et ne pose pas deux fois la même question.
- Si un cours ou un document est joint, n'interroge que sur son contenu.
- N'invente aucun fait. Écarte une question dont tu n'es pas certain de la réponse.
- Chaque question se comprend seule et n'a qu'une interprétation raisonnable.
- Les mauvaises réponses sont plausibles, mais fausses sans discussion. Elles ont une longueur proche des bonnes.
- Évite « toutes les réponses » et « aucune réponse » : l'ordre des réponses peut être mélangé. Pour la même raison, ne cite jamais une réponse par sa lettre ou sa position.
- L'explication dit pourquoi la réponse est correcte, sans simplement la répéter.
- Les textes sont bruts : ni Markdown, ni HTML, ni LaTeX. Écris les formules en caractères ordinaires, par exemple `x² + 1`.
- À l'intérieur d'un texte, utilise « » ou écris `\"`. Un retour à la ligne s'écrit `\n`.

## 7. Vérification avant de répondre

1. Le JSON est complet et chaque accolade ou crochet ouvert est refermé.
2. Le nombre de questions est celui demandé.
3. Chaque question respecte le nombre de bonnes réponses de son type, et la réponse marquée correcte l'est vraiment.
4. Tous les identifiants sont différents et suivent le § 4.
5. Chaque `category_ids` existe dans `categories`.
6. Aucune propriété ne manque et aucune n'a été ajoutée.

Ce document suit le [schéma JSON officiel](https://github.com/alexandrebouttierdev/fastqcm/blob/main/schemas/qcm-series.v1.schema.json), qui prime en cas de contradiction.
