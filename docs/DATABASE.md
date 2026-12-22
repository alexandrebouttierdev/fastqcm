# Schéma PostgreSQL de référence

- Statut : **contrat de référence pour l'implémentation initiale**
- SGBD : PostgreSQL via Supabase
- Clés techniques : UUID générés par l'application, y compris hors ligne ; `gen_random_uuid()` sert de valeur par défaut
- Décisions associées : [ADR-0010](DECISIONS/ADR-0010-arbitrages-modele-de-donnees.md)
- Dates : `timestamptz`, stockées en UTC
- Convention : noms SQL en `snake_case`
- Propriétaire : `user_id` référencé à `auth.users(id)`

Ce document remplace l'ancien modèle conceptuel. Il fixe le modèle relationnel cible du cœur fonctionnel. Les tables de préférences, statistiques matérialisées, appareils et diagnostics de synchronisation restent des extensions et ne doivent pas être créées avant qu'un cas d'usage concret les nécessite.

## 1. Décisions structurantes

1. Les questions, réponses et catégories sont **normalisées en tables relationnelles**. Aucun document JSONB ne remplace ces relations.
2. Une série représente une identité logique ; son contenu est porté par des versions, immuables dès qu'elles sont jouables.
3. Chaque version contient ses propres questions, réponses et catégories. Une modification crée une nouvelle version complète.
4. Une tentative référence obligatoirement la version exacte jouée. Les réponses et l'ordre présenté sont enregistrés séparément.
5. Les données utilisateur portent un `user_id`. Les relations parent/enfant sont protégées par des clés étrangères composites afin d'empêcher les références croisées entre comptes.
6. L'archivage et la suppression logique sont deux états distincts.
7. Les suppressions physiques en cascade ne sont pas utilisées pour les séries, versions et tentatives.
8. Supabase Auth reste la seule source des identifiants et mots de passe. Aucun secret d'authentification n'est stocké dans les tables métier.
9. `id` est une clé technique, jamais exportée. `exchange_id` est l'identité portée par le contrat JSON : il est conservé d'une version à l'autre et lors d'un import fidèle, et plusieurs comptes peuvent posséder le même.

## 2. Tables et colonnes

### 2.1 Profils

`profiles`
- `user_id uuid primary key references auth.users(id) on delete cascade`
- `pseudonym text not null` (1–40 caractères)
- `avatar_id text null` (identifiant d'un avatar fourni par l'application, jamais une URL arbitraire)
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`

Le profil est créé à l'inscription via un mécanisme serveur sécurisé. Les préférences d'interface sont stockées séparément dans IndexedDB au départ ; une table cloud dédiée sera ajoutée avec le contrat précis des préférences.

### 2.2 Thèmes et sous-thèmes

`themes`
- `id uuid primary key default gen_random_uuid()`
- `user_id uuid not null references auth.users(id)`
- `name text not null` (1–100 caractères)
- `description text null` (maximum 500 caractères)
- `position integer not null default 0`
- `archived_at timestamptz null`
- `deleted_at timestamptz null`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`
- Unique : `(id, user_id)`

`subthemes`
- `id uuid primary key default gen_random_uuid()`
- `user_id uuid not null references auth.users(id)`
- `theme_id uuid not null`
- `name text not null` (1–100 caractères)
- `description text null` (maximum 500 caractères)
- `position integer not null default 0`
- `archived_at timestamptz null`
- `deleted_at timestamptz null`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`
- FK composite : `(theme_id, user_id) -> themes(id, user_id)`
- Unique : `(id, user_id)`

La hiérarchie est strictement limitée à Thème → Sous-thème → Série. Aucun sous-sous-thème.

### 2.3 Séries et versions

`qcm_series` est l'identité logique et le point d'attache à la bibliothèque.

- `id uuid primary key default gen_random_uuid()`
- `exchange_id uuid not null default gen_random_uuid()` (`series_id` du contrat JSON)
- `user_id uuid not null references auth.users(id)`
- `subtheme_id uuid not null`
- `current_version_id uuid null` (version actuellement publiée/jouable)
- `status text not null check (status in ('draft','in_review','playable','archived'))`
- `archived_at timestamptz null`
- `deleted_at timestamptz null`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`
- FK composite : `(subtheme_id, user_id) -> subthemes(id, user_id)`
- Unique : `(id, user_id)` et `(user_id, exchange_id)`

`qcm_series_versions` porte une photographie complète du contenu, immuable dès le statut `playable`.

- `id uuid primary key default gen_random_uuid()`
- `user_id uuid not null`
- `series_id uuid not null`
- `version_number integer not null check (version_number > 0)`
- `title text null` (maximum 120 caractères)
- `description text null` (maximum 2 000 caractères)
- `status text not null check (status in ('draft','in_review','playable','superseded'))`
- `difficulty text null check (difficulty in ('easy','medium','hard'))`
- `question_order text not null check (question_order in ('fixed','shuffled'))`
- `answer_order text not null check (answer_order in ('fixed','shuffled'))`
- `timer_mode text not null check (timer_mode in ('none','per_question','whole_series'))`
- `timer_seconds integer null check (timer_seconds between 1 and 86400)`
- CHECK : `(timer_mode = 'none' AND timer_seconds IS NULL) OR (timer_mode <> 'none' AND timer_seconds IS NOT NULL)`
- `show_explanations boolean not null default true`
- `pass_threshold numeric(5,2) null check (pass_threshold between 0 and 100)`
- `category_selection_mode text not null default 'free' check (category_selection_mode in ('free','configured','balanced'))`
- `created_by uuid not null references auth.users(id)`
- `created_at timestamptz not null default now()`
- `validated_at timestamptz null`
- `change_summary text null`
- CHECK : `status in ('draft','in_review') OR (title IS NOT NULL AND btrim(title) <> '' AND difficulty IS NOT NULL AND pass_threshold IS NOT NULL)`
- FK composite : `(series_id, user_id) -> qcm_series(id, user_id)`
- Unique : `(series_id, version_number)`, `(id, user_id)` et `(id, series_id, user_id)`

Une contrainte différée ou une opération transactionnelle garantit que `current_version_id` désigne une version de la même série et du même utilisateur, au statut `playable`. La création d'une version et la bascule de version courante sont transactionnelles.

Le statut `playable` de la série est dérivé de la présence d'une version courante jouable ; la série ne doit pas être jouable sans version courante.

### 2.4 Questions, réponses et catégories

`qcm_questions`
- `id uuid primary key default gen_random_uuid()`
- `exchange_id uuid not null default gen_random_uuid()`
- `user_id uuid not null`
- `series_version_id uuid not null`
- `position integer not null check (position >= 0)`
- `question_type text not null check (question_type in ('single_choice','multiple_choice','true_false'))`
- `content text not null` (maximum 2 000 caractères ; vide autorisé avant publication)
- `explanation text null` (maximum 5 000 caractères)
- `is_difficult boolean not null default false`
- `points numeric(8,2) not null default 1 check (points between 0.01 and 1000)`
- `penalty_per_wrong_selection numeric(8,2) not null default 0 check (penalty_per_wrong_selection >= 0)`
- `created_at timestamptz not null default now()`
- FK composite : `(series_version_id, user_id) -> qcm_series_versions(id, user_id)`
- Unique : `(series_version_id, position)`, `(series_version_id, exchange_id)`, `(id, user_id)` et `(id, series_version_id, user_id)`

`qcm_answers`
- `id uuid primary key default gen_random_uuid()`
- `exchange_id uuid not null default gen_random_uuid()`
- `user_id uuid not null`
- `question_id uuid not null`
- `position integer not null check (position between 0 and 7)`
- `content text not null` (maximum 1 000 caractères ; vide autorisé avant publication)
- `is_correct boolean not null default false`
- FK composite : `(question_id, user_id) -> qcm_questions(id, user_id)`
- Unique : `(question_id, position)`, `(question_id, exchange_id)` et `(id, question_id, user_id)`

Règles validées au niveau domaine et revérifiées par la fonction de publication :
- 1 à 250 questions par version.
- Aucun texte de question ou de réponse vide ou composé uniquement d'espaces.
- 2 à 8 réponses par question.
- `single_choice` : exactement une réponse correcte.
- `multiple_choice` : au moins une réponse correcte et au moins une incorrecte.
- `true_false` : exactement deux réponses, libellées canoniquement « Vrai » puis « Faux », une seule correcte.
- Les réponses multiples sont corrigées avec le barème défini dans `docs/JSON_SCHEMA.md`.

`question_categories`
- `id uuid primary key default gen_random_uuid()`
- `exchange_id uuid not null default gen_random_uuid()`
- `user_id uuid not null`
- `series_version_id uuid not null`
- `name text not null` (1–60 caractères)
- FK composite vers `qcm_series_versions(id, user_id)`
- Unique : `(series_version_id, name)`, `(series_version_id, exchange_id)`, `(id, user_id)` et `(id, series_version_id, user_id)`

`question_category_links`
- `user_id uuid not null`
- `series_version_id uuid not null`
- `question_id uuid not null`
- `category_id uuid not null`
- PK : `(question_id, category_id)`
- FK composites : `(question_id, series_version_id, user_id) -> qcm_questions(id, series_version_id, user_id)` et `(category_id, series_version_id, user_id) -> question_categories(id, series_version_id, user_id)`
- Ces clés garantissent que la question et la catégorie appartiennent à la même version et au même propriétaire.

Les catégories sont définies à l'échelle d'une version de série et peuvent être associées à plusieurs questions. Elles sont facultatives et multiples.

### 2.5 Tentatives et réponses

`attempts`
- `id uuid primary key default gen_random_uuid()`
- `user_id uuid not null references auth.users(id)`
- `series_id uuid not null`
- `series_version_id uuid not null`
- `mode text not null check (mode in ('classic','exam','training','timed','survival'))`
- `status text not null check (status in ('in_progress','paused','completed','abandoned'))`
- `question_count integer not null check (question_count between 1 and 250)`
- `score numeric(10,2) null`
- `max_score numeric(10,2) null`
- `started_at timestamptz not null default now()`
- `completed_at timestamptz null`
- `elapsed_seconds integer not null default 0 check (elapsed_seconds >= 0)`
- `settings_snapshot jsonb not null` (réglages temporaires effectifs de cette tentative, validés par Zod)
- CHECK : `(status = 'completed') = (score IS NOT NULL AND max_score IS NOT NULL)`
- CHECK : `(score IS NULL) = (max_score IS NULL)`
- Unique : `(id, user_id)`, `(id, series_id, user_id)` et `(id, series_version_id, user_id)`
- FK composite vers série : `(series_id, user_id) -> qcm_series(id, user_id)`
- FK composite vers version : `(series_version_id, series_id, user_id) -> qcm_series_versions(id, series_id, user_id)`.

`attempt_questions`
- `id uuid primary key default gen_random_uuid()`
- `user_id uuid not null`
- `attempt_id uuid not null`
- `series_version_id uuid not null`
- `question_id uuid not null`
- `position integer not null check (position >= 0)`
- `status text not null check (status in ('unanswered','answered'))`
- `is_flagged boolean not null default false`
- `time_spent_seconds integer not null default 0 check (time_spent_seconds >= 0)`
- `question_snapshot jsonb not null` (copie de restitution de la question, réponses et barème)
- FK composite vers tentative : `(attempt_id, series_version_id, user_id) -> attempts(id, series_version_id, user_id)`, qui garantit que la question vient de la version jouée
- FK composite vers question : `(question_id, series_version_id, user_id) -> qcm_questions(id, series_version_id, user_id)`
- Unique : `(attempt_id, position)` et `(id, question_id, user_id)`

`attempt_answers`
- `attempt_question_id uuid not null`
- `question_id uuid not null`
- `answer_id uuid not null`
- `user_id uuid not null`
- `selected_at timestamptz not null default now()`
- PK : `(attempt_question_id, answer_id)`
- FK composite : `(attempt_question_id, question_id, user_id) -> attempt_questions(id, question_id, user_id)`
- FK composite : `(answer_id, question_id, user_id) -> qcm_answers(id, question_id, user_id)`
- Ces clés empêchent de sélectionner une réponse appartenant à une autre question.

Les snapshots permettent de restituer une tentative sans dépendre de modifications futures. Ils ne sont pas une source de vérité pour le Builder : ils sont des instantanés de lecture, validés et écrits par le service de tentative.

### 2.6 Progression et gamification

`xp_transactions` (journal append-only)
- `id uuid primary key default gen_random_uuid()`
- `user_id uuid not null references auth.users(id)`
- `attempt_id uuid null`
- `reason text not null check (reason in ('correct_answer','pass_bonus','personal_record_bonus','adjustment'))`
- `amount integer not null check (amount <> 0)`
- `created_at timestamptz not null default now()`
- FK composite facultative : `(attempt_id, user_id) -> attempts(id, user_id)`
- Une transaction d'XP existante n'est jamais modifiée ; une correction est une nouvelle ligne compensatoire.

`user_progress`
- `id uuid primary key default gen_random_uuid()`
- `user_id uuid not null references auth.users(id)`
- `scope_type text not null check (scope_type in ('theme','subtheme','series'))`
- `scope_id uuid not null`
- `mastery text not null check (mastery in ('discovery','in_progress','mastered'))`
- `updated_at timestamptz not null default now()`
- Unique : `(user_id, scope_type, scope_id)`

`personal_records`
- `id uuid primary key default gen_random_uuid()`
- `user_id uuid not null references auth.users(id)`
- `series_id uuid not null`
- `best_score numeric(10,2) not null`
- `best_percentage numeric(5,2) not null check (best_percentage between 0 and 100)`
- `best_elapsed_seconds integer null`
- `attempt_id uuid not null`
- `updated_at timestamptz not null default now()`
- Unique : `(user_id, series_id)`
- FK composites : `(series_id, user_id) -> qcm_series(id, user_id)` et `(attempt_id, series_id, user_id) -> attempts(id, series_id, user_id)`

Les formules exactes de niveau, d'XP et de maîtrise relèvent du domaine. Les agrégats persistés ne remplacent pas le journal d'XP et l'historique des tentatives.

### 2.7 Favoris et collections

`favorite_series`: `user_id`, `series_id`, `created_at`; PK `(user_id, series_id)`.

`favorite_questions`: `user_id`, `question_id`, `created_at`; PK `(user_id, question_id)`. Un favori de question cible l'identité de question d'une version précise. Lors d'une nouvelle version, il ne se reporte pas automatiquement.

`collections`: `id`, `user_id`, `name` (1–100), `description`, `created_at`, `updated_at`, `deleted_at` ; unique `(id, user_id)`.

`collection_items`: `collection_id`, `user_id`, `item_type` (`series` ou `question`), `series_id` nullable, `question_id` nullable, `position`; contrainte garantissant exactement une cible selon `item_type`. Toutes les références sont protégées par FK composites de propriétaire.

## 3. Relations

- Auth user 1—1 profile.
- User 1—N themes.
- Theme 1—N subthemes.
- Subtheme 1—N series.
- Series 1—N versions.
- Version 1—N questions et catégories.
- Question 1—N answers ; Question N—N catégories.
- Version 1—N attempts.
- Attempt 1—N attempt_questions ; attempt_question 1—N attempt_answers.
- User 1—N XP transactions, progression, records, favoris et collections.

## 4. Index de référence

Créer au minimum :
- index sur toutes les colonnes `user_id` utilisées dans les filtres et politiques RLS ;
- `subthemes(theme_id, position)` ;
- `qcm_series(subtheme_id, updated_at desc)` ;
- `qcm_series_versions(series_id, version_number desc)` ;
- `qcm_questions(series_version_id, position)` ;
- `qcm_answers(question_id, position)` ;
- `question_category_links(category_id, question_id)` ;
- `attempts(user_id, started_at desc)` ;
- `attempt_questions(attempt_id, position)` ;
- `xp_transactions(user_id, created_at desc)` ;
- `user_progress(user_id, scope_type, scope_id)` ;
- `personal_records(user_id, series_id)`.

Ajouter les index partiels pour les lignes non supprimées si les requêtes le justifient. Ne pas ajouter de GIN/trigramme avant mesure des recherches réelles.

## 5. RLS et sécurité

RLS activé et obligatoire sur chaque table accessible depuis le client Supabase.

Politique générale : `auth.uid() = user_id` pour SELECT/INSERT/UPDATE/DELETE. Les opérations sensibles (validation de version, changement de version courante, XP, clôture de tentative, suppression de compte) passent par des fonctions SQL/Edge Functions contrôlées ; le client ne peut pas s'attribuer des XP ni publier directement une version sans validation.

Les tables enfants vérifient également le propriétaire via les FK composites. Les politiques ne doivent pas se limiter à vérifier un `user_id` fourni par le client.

La clé `service_role` ne doit jamais être exposée au navigateur. Les fonctions privilégiées valident l'utilisateur appelant et n'acceptent pas un propriétaire arbitraire.

Voir [RLS.md](./RLS.md) pour les politiques détaillées et les tests d'isolation.

## 6. Versionnement et cycle de vie

- Brouillon : contenu modifiable, éventuellement incomplet.
- En révision : contenu encore modifiable et éventuellement incomplet ; validation technique puis confirmation pédagogique.
- Jouable : version complète et immuable. La fonction de publication vérifie toutes les règles du § 2.4 dans la même transaction.
- Superseded : ancienne version remplacée, conservée pour l'historique.
- Archivée : état de la série, sans suppression de ses versions.
- Suppression logique : `deleted_at`, distinct de `archived_at`.
- Suppression définitive : procédure dédiée, confirmation et règles de rétention ; jamais une cascade accidentelle depuis un thème.

Restaurer une ancienne version crée une nouvelle version en révision. Une tentative passée n'est jamais réécrite.

## 7. Synchronisation et stockage local

Dexie/IndexedDB est la source de travail locale hors ligne et contient une queue persistante. Le schéma cloud ne duplique pas cette queue par défaut. L'idempotence des mutations cloud est assurée par un identifiant d'opération UUID conservé dans les métadonnées de mutation et une table de déduplication uniquement si les garanties transactionnelles l'exigent.

Aucune table `sync_devices`, `conflict_records` ou `sync_operations` n'est créée dans le socle initial : l'historique détaillé reste local tant qu'un besoin multi-appareils démontré ne justifie sa persistance cloud.

## 8. Migrations

- Fichiers SQL versionnés dans `supabase/migrations/`.
- Chaque migration doit activer RLS et fournir ses politiques avant exposition client.
- Tester contraintes, transactions, FK, triggers et politiques avec plusieurs utilisateurs fictifs.
- Tester les accès directs REST/PostgREST, pas uniquement les repositories frontend.
- Tester qu'un utilisateur ne peut ni lire, ni modifier, ni référencer les données d'un autre.
- Aucun test destructif sur la production.
- Pas de rollback destructif automatique : migration corrective si des données ont été écrites.

## 9. Choix explicitement reportés

Ne font pas partie du schéma initial : table cloud des préférences, sessions/appareils, journal d'audit exhaustif, table de conflits multi-device, sauvegardes applicatives, statistiques pré-agrégées et stockage de médias. Les ajouter par migration dédiée quand le contrat fonctionnel est défini.

Les durées de rétention et règles légales de suppression doivent être documentées avant mise en production ; ce document ne les invente pas.
