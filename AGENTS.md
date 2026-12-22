# AGENTS.md — Instructions Codex et agents de code

## 1. Source de vérité

Avant toute tâche, lire README.md, docs/README.md, les spécifications concernées et les ADR pertinents. Les instructions locales priment pour leur périmètre si elles ne contredisent pas les règles globales.

Ne jamais inventer une décision marquée « À spécifier » ou « À arbitrer ». Demander validation avant l'implémentation concernée.

## 2. Méthode obligatoire

Pour toute tâche importante :
1. Examiner dépôt et fichiers concernés.
2. Reformuler objectif et critères d'acceptation.
3. Proposer un plan avant modification.
4. Identifier impacts domaine, données, sync, sécurité, tests et docs.
5. Travailler par petites étapes.
6. Ajouter/adapter les tests.
7. Exécuter les vérifications.
8. Actualiser la documentation.
9. Fournir un rapport exact des fichiers, tests, résultats et limites.

Ne jamais prétendre qu'un test a réussi sans l'avoir exécuté.

## 3. Architecture non négociable

- Frontend Feature-First.
- Aucune logique métier dans les vues/composants de présentation.
- Hooks métier dans chaque feature.
- Hooks génériques dans src/hooks/.
- Composants propres à leur feature.
- UI générique dans src/components/ui/.
- Layout dans src/components/layout/.
- Flux Hooks → Cas d'usage → Repositories → Sources de données locale ou Supabase.
- Aucun appel Supabase dans les vues.
- Interfaces et implémentations séparées.
- Schémas Zod centralisés.
- Erreurs typées et Result explicite.
- Moteur QCM indépendant de React.
- Moteur sync indépendant de React.
- Phaser réservé aux animations/interactions visuelles.

## 4. Stack

React, TypeScript, Vite, Tailwind CSS, Zustand, TanStack Query, React Hook Form, Zod, Phaser.js, Dexie.js, Workbox, Supabase, Playwright et pnpm.

Ne pas ajouter une technologie majeure sans justifier le besoin et proposer un ADR si l'architecture change.

## 5. Règles produit

- Hiérarchie thème → sous-thème → série.
- Types : réponse unique, réponses multiples, Vrai/Faux.
- Maximum 250 questions par série.
- 2 à 8 réponses par question.
- Limites de caractères dans le cahier des charges.
- Séries versionnées ; tentatives liées à la version exacte.
- Cinq modes : classique, examen, entraînement, chronométré, survie.
- Pas d'images au MVP.
- Import/export JSON uniquement.
- Pas d'IA intégrée.
- Aucun partage public ou social.

## 6. Données et sécurité

- IndexedDB via Dexie derrière une abstraction.
- Supabase cloud.
- RLS sur tables utilisateur exposées.
- Service-role key jamais côté client.
- Aucun test avec données de production.
- Aucun changement offline supprimé silencieusement.
- Aucun secret ou contenu personnel dans les logs.
- Toute nouvelle table inclut policies et tests multi-utilisateurs.

## 7. Synchronisation

Pas de realtime ni de polling périodique. Queue locale persistante, idempotence, retry backoff, détection de conflits et sauvegarde avant résolution. Aucun last-write-wins silencieux. Moteur indépendant de React.

## 8. Qualité

TypeScript strict, ESLint, Prettier, tests unitaires/intégration/Property-Based/mutation/E2E selon le domaine. Couverture minimale 80 % globale et 95 % moteur métier/composants critiques. Tests sécurité, RLS, performance et accessibilité. CI bloque les PR non conformes.

## 9. Langue et commits

Identifiants/code en anglais ; commentaires et documentation en français. Conventional Commits avec descriptions en français.

## 10. Interdictions

Ne pas contourner repositories, mettre métier dans composants, mélanger Phaser et règles métier, intégrer API IA, créer partage public, supprimer données non synchronisées, modifier une version utilisée par une tentative ou réaliser migration destructive sans plan/tests/validation.

## 11. Rapport final

Fournir résumé, fichiers modifiés, décisions, commandes/tests réellement exécutés, résultats, risques, points non traités et documentation mise à jour.
