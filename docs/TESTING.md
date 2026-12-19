# Stratégie de tests

## 1. Objectifs

Détecter les régressions, vérifier les règles métier, garantir l'isolation des comptes et protéger offline/synchronisation.

## 2. Types de tests

### Unitaires
Domaine pur, scores/XP, transitions, chronomètres, validation, migrations JSON et résolution de conflits.

### Property-Based
Invariants sur données générées : calculs, cohérence des réponses, idempotence, sérialisation/désérialisation, ordre avec seed et migrations sans perte.

### Mutation
Mesurer si les tests détectent des modifications erronées des règles critiques.

### Intégration
Repositories Dexie/Supabase, Edge Functions, transactions IndexedDB, queue, PostgreSQL, RLS et migrations.

### E2E Playwright
Onboarding, auth, thèmes, Builder, validation, import/export, doublons, cinq modes, pause/reprise, résultats, favoris, révision, collections, statistiques, sync et déconnexion.

## 3. Couverture minimale

- 80 % globale.
- 95 % moteur métier.
- 95 % composants critiques : score, validation, sync, sécurité et données.

La couverture seule ne remplace pas des assertions pertinentes.

## 4. Navigateurs et appareils

Cible : deux dernières versions majeures de Chrome, Safari, Firefox et Edge selon disponibilité des runners. Safari doit être testé sur runner macOS approprié ; Chromium ne remplace pas Safari. Tests mobiles/tablettes pour PWA, installation, orientation, IndexedDB, Service Worker et Phaser.

## 5. Offline et résilience

Perte réseau, édition/jeu offline, fermeture brutale, redémarrage, retour réseau, retry/backoff, réponse serveur perdue après écriture, rejeu idempotent, conflits, queue volumineuse, migration, quota IndexedDB et mise à jour Service Worker.

## 6. Charge et résistance

Bibliothèques de milliers de questions, recherches, pagination, import volumineux, sync de nombreuses opérations, connexions concurrentes et réseau dégradé. Les seuils de latence, débit, mémoire et tailles de dataset doivent être chiffrés avant d'être bloquants.

## 7. Sécurité

Tests RLS multi-utilisateurs, accès horizontal/vertical, OWASP, fuzzing JSON, auth/session, audit dépendances, secrets, analyse statique et intrusion automatisée.

## 8. Accessibilité

Contrôles automatisés et manuels WCAG 2.2 AA : clavier, focus, labels, lecteurs d'écran, contrastes, zoom/texte, reduced motion et feedback non uniquement coloré.

## 9. CI

Bloquer PR si Prettier, ESLint, TypeScript strict, tests, couverture, contrats, audit dépendances/secrets, migrations/RLS, SonarQube, build, budgets performance ou contrôles accessibilité requis échouent.

Mutation et charge étendues peuvent tourner sur workflows planifiés/release ; échecs critiques bloquent une release.

## 10. Validation par module

Chaque module fournit critères d'acceptation, tests automatisés, vérification manuelle, rapport, preuves reproductibles, anomalies restantes et liens vers issues.

## 11. Données de test

Utiliser des données synthétiques. Ne jamais copier les données utilisateurs en test. Aucun test sur la production.
