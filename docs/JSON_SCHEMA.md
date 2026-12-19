# Contrat JSON des QCM

## 1. Objectif et statut

JSON est le seul format officiel d'import/export des séries. Ce document fixe les exigences du contrat ; le JSON Schema versionné et ses fixtures canoniques restent à produire après arbitrage des points ouverts.

## 2. Principes

- UTF-8 et JSON strict.
- Texte brut uniquement dans les contenus.
- Pas de HTML, Markdown ou WYSIWYG.
- Version de schéma obligatoire.
- Identifiant unique de série.
- Validation stricte via Zod.
- Migration des anciennes versions prises en charge.
- Aucune correction automatique.
- Taille maximale : 10 Mo.

## 3. Structure logique

Le document contient une version de schéma, un identifiant stable de série, titre, description, difficulté, paramètres, métadonnées exportables et questions.

Chaque question contient identifiant, type, texte, réponses, références des bonnes réponses, explication facultative, catégories facultatives multiples, indicateur question difficile et paramètres de barème.

Chaque réponse possède un identifiant stable et un texte. Les positions doivent être déterministes si l'ordre est conservé.

## 4. Limites

| Élément | Limite |
|---|---:|
| Fichier | 10 Mo |
| Questions/série | 250 |
| Réponses/question | 2 à 8 |
| Texte question | 2 000 caractères |
| Texte réponse | 1 000 caractères |
| Explication | 5 000 caractères |

## 5. Types

- Réponse unique : exactement une bonne réponse.
- Réponses multiples : une ou plusieurs bonnes réponses ; correction partielle à spécifier.
- Vrai/Faux : représentation canonique à arbitrer (réponses explicites ou booléen).

Aucun type supplémentaire ne doit être accepté sans évolution versionnée.

## 6. Paramètres

Le contrat doit représenter difficulté globale, mélange et ordre des questions, ordre des réponses, chrono activé, type par question ou total, durée, explications, seuil, catégories et règles de répartition, barème et pénalités.

Les réglages temporaires d'une partie ne modifient pas les paramètres persistants de la série.

## 7. Doublons

À l'import :
- même identifiant et même contenu : doublon exact ;
- même identifiant et contenu différent : conflit de contenu ;
- identifiant différent et contenu similaire : doublon potentiel.

Choix : ignorer, remplacer ou importer comme copie indépendante. La copie reçoit un nouvel identifiant. La canonicalisation pour comparer les contenus doit être spécifiée et testée.

## 8. Migration

Chaque version possède validateur, migration déterministe, tests, fixtures valides/invalides et rapport source/cible/transformations/avertissements/erreurs.

Aucune perte silencieuse. Si migration impossible, bloquer l'import avec explication.

## 9. Import

1. Vérifier extension, taille, encodage.
2. Parser sans exécuter de contenu.
3. Identifier le schéma.
4. Valider version source.
5. Migrer si nécessaire.
6. Valider schéma courant et invariants métier.
7. Détecter doublons.
8. Prévisualiser contenu et rapport.
9. Laisser corriger manuellement dans Builder si souhaité.
10. Confirmer avant enregistrement.

## 10. Export

Inclure les données complètes de la série : titre, description, difficulté, métadonnées de thème/sous-thème, questions, réponses, bonnes réponses, explications, barème, paramètres et version de format.

Ne pas inclure identifiants de compte, tokens, données d'autres utilisateurs, historique personnel ou statistiques dans l'export d'une série. L'export RGPD complet est distinct.

## 11. Fichiers à produire à l'implémentation

- schemas/qcm-series.v1.schema.json
- validateurs Zod et types du package json-contract
- fixtures valides et invalides
- migrations de versions
- tests de compatibilité

## 12. À arbitrer

Noms définitifs des propriétés, format d'identifiants, représentation Vrai/Faux, champs optionnels, correction partielle, canonicalisation des doublons et politique des propriétés inconnues. Le schéma ne doit pas être annoncé comme final avant validation.
