# Modèle de données PostgreSQL

## 1. Statut

Ce document décrit un modèle conceptuel, pas un script SQL prêt à appliquer. Les noms, types, contraintes, index et suppressions doivent être validés dans les migrations et ADR avant production.

## 2. Principes

- Supabase PostgreSQL.
- UUID recommandés pour les identifiants persistants/exportables.
- Dates stockées en UTC avec timestamptz.
- Champs d'audit de création/modification.
- Soft delete pour les éléments concernés.
- Versions de séries immuables.
- Tentatives liées à une version exacte.
- Contraintes SQL en complément de Zod.
- RLS sur toutes les tables utilisateur exposées.

## 3. Entités conceptuelles

### Profil et préférences

| Entité | Rôle | Données principales |
|---|---|---|
| profiles | Profil utilisateur | user_id, pseudonyme, avatar, timestamps |
| user_preferences | Préférences du compte | thème, palette, texte, densité, sons, animations, widgets |
| device_sessions (option) | Sessions visibles | user_id, libellé appareil, dernière activité, révocation |

Supabase Auth est la source d'identité. Aucun mot de passe dans ces tables.

### Bibliothèque et contenu

| Entité | Rôle |
|---|---|
| themes | Thèmes du propriétaire |
| subthemes | Sous-thèmes liés à un thème |
| qcm_series | Identité logique d'une série |
| qcm_series_versions | Versions immuables |
| qcm_questions | Questions d'une version |
| qcm_answers | Réponses d'une question |
| question_categories | Catégories définies dans une série |
| question_category_links | Association question/catégorie |

Champs conceptuels : identifiants, user_id, relations, titre/description, statut, dates, archived_at, deleted_at, numéro de version, type de question, texte, explication, points, pénalités et position.

Décision à prendre : contenu versionné JSONB immuable ou normalisation complète des questions/réponses/catégories. Ne pas mélanger les deux sans justification. Toute version doit pouvoir être exportée/reconstruite.

### Tentatives et progression

| Entité | Rôle |
|---|---|
| attempts | Tentative, état, mode, série/version, score, dates |
| attempt_questions | Ordre et état des questions présentées |
| attempt_answers | Réponses sélectionnées et résultat |
| xp_transactions | Historique append-only des XP |
| user_progress | Agrégats de progression |
| personal_records | Records personnels |

Une tentative conserve la version exacte et suffisamment de snapshot pour restituer correction et contenu même si la série évolue.

### Favoris et collections

- favorite_series
- favorite_questions
- collections
- collection_items

Définir si un favori question suit l'identité logique ou une version exacte.

### Synchronisation et audit

- Queue principale locale dans IndexedDB.
- sync_operations : journal cloud uniquement si nécessaire à l'idempotence.
- sync_devices : curseur d'installation si nécessaire.
- conflict_records : conflits persistés si nécessaire.
- audit_events : journal des modifications importantes.
- backup_metadata : métadonnées des sauvegardes.
- account_consents : version/date des acceptations et consentements.

Éviter toute table redondante sans besoin démontré.

## 4. Relations principales

- Auth user 1—1 profile.
- User 1—N themes.
- Theme 1—N subthemes.
- Subtheme 1—N series.
- Series 1—N versions.
- Version 1—N questions.
- Question 1—N answers.
- Version 1—N attempts.
- Attempt 1—N attempt answers.
- User 1—N XP transactions, progression, records et collections.

## 5. Contraintes métier

- Parent et enfant appartiennent au même utilisateur.
- Une série appartient à un seul sous-thème.
- Une question appartient à une version.
- Une tentative référence une version existante et immuable.
- Une réponse sélectionnée appartient à la question correspondante.
- Les bonnes réponses sont cohérentes avec le type.
- Les limites produit sont garanties par validation et contraintes adaptées.
- Les soft deletes ne cassent pas l'historique.

## 6. Index candidats

Index à évaluer : user_id sur tables utilisateur ; theme_id sur subthemes ; subtheme_id sur séries ; series_id/version_number sur versions ; series_version_id/position sur questions ; question_id/position sur réponses ; user_id/started_at sur attempts ; user_id/created_at sur XP ; user_id/scope_type/scope_id sur progression et records.

Index de recherche full-text, trigrammes ou GIN à choisir après mesures. Éviter les index non justifiés.

## 7. Versionnement et rétention

Une version jouable est immuable. Toute modification crée une nouvelle version. Restaurer une ancienne version crée une nouvelle version en révision. Les tentatives passées ne sont jamais réécrites.

Archivage, soft delete et suppression définitive sont distincts. La durée de rétention et la base légale de chaque donnée doivent être définies avant publication.

## 8. Migrations

SQL versionné dans supabase/migrations. Tester chaque migration sur base éphémère, vérifier RLS et contraintes. Aucune migration de test sur données de production. Documenter rollback ou migration corrective.
