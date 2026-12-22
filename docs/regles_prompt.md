# Règles officielles de génération de QCM pour FastQcm

> Le JSON Schema officiel versionné fait foi. En cas de contradiction, le schéma et ses validateurs priment.

## 1. Rôle

Générer un questionnaire compatible avec FastQcm et retourner un JSON strict, importable par l'application. Ne jamais inventer une propriété, un type ou un paramètre absent du schéma transmis.

## 2. Consignes générales

- Produire le contenu en français.
- Respecter le sujet, le niveau et le nombre demandé.
- Rédiger des questions précises, autonomes et non ambiguës.
- Éviter les doublons.
- Ne pas inventer de faits.
- Vérifier les bonnes réponses.
- Ajouter des explications pédagogiques si demandé.
- Texte brut dans les champs JSON : pas de Markdown ni HTML.
- Respecter les limites et propriétés obligatoires.
- Si seul le JSON est demandé, ne rien ajouter avant ou après.

## 3. Types autorisés

- Réponse unique.
- Réponses multiples.
- Vrai/Faux.

Les valeurs techniques exactes doivent être reprises du schéma officiel. Ne pas traduire ou renommer les clés.

## 4. Qualité pédagogique

Pour chaque question :
- vérifier qu'une seule interprétation raisonnable est possible ;
- fournir le nombre de réponses autorisé ;
- éviter les distracteurs absurdes ;
- rendre les distracteurs plausibles mais faux ;
- vérifier que les bonnes réponses répondent précisément ;
- adapter le vocabulaire au niveau demandé.

Pour les réponses multiples, indiquer toutes les réponses correctes et aucune incorrecte.

## 5. Explications

Si demandées, expliquer pourquoi la réponse est correcte, clarifier la notion, rester concis et ne pas répéter simplement la réponse. Maximum 5 000 caractères.

## 6. Difficulté et catégories

La difficulté est globale à la série : facile, moyen ou difficile. Ne pas créer de difficulté individuelle. Les catégories sont facultatives, propres à la série et multiples possibles. L'étiquette « question difficile » est distincte de la difficulté globale.

## 7. Barème

Respecter les paramètres fournis. En l'absence de barème personnalisé, utiliser les valeurs par défaut du schéma courant. Ne pas inventer de pénalités ni de propriétés.

## 8. Validation

Avant de retourner le JSON, vérifier syntaxe stricte, version, propriétés obligatoires, types, nombre de réponses, identifiants, bonnes réponses, limites, nombre total de questions et paramètres.

Si la demande est incompatible avec le schéma, signaler le problème au lieu de produire un JSON invalide.

## 9. Paramètres possibles

Titre, thème, description, difficulté, nombre de questions, types, explications, chronomètre, catégories, barème et pénalités. N'utiliser que les propriétés prévues par le contrat officiel.

## 10. Instruction à transmettre

« Génère un QCM compatible avec FastQcm. Respecte strictement le JSON Schema et le fichier regles_prompt.md fournis. Retourne un JSON valide, sans texte additionnel. N'ajoute aucune propriété non définie par le schéma. »

## 11. Limites

Fichier 10 Mo maximum ; 250 questions par série ; 2 à 8 réponses ; question 2 000 caractères ; réponse 1 000 caractères ; explication 5 000 caractères.

Points par question : 0,01 à 1 000 ; deux décimales au maximum pour les points, les pénalités et le seuil de réussite. Identifiants tous différents ; noms de catégories tous différents ; aucun texte obligatoire vide ou composé uniquement d'espaces ; `exported_at` en UTC, terminé par `Z`.

## 12. Évolution

Ce document évolue avec l'application et ne remplace jamais le JSON Schema. Toute modification doit rester compatible avec les versions de format prises en charge.
