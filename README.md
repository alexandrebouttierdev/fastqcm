# FastQcm

FastQcm est une application web progressive (PWA) de création, d'organisation, d'importation, d'exportation et de lecture de questionnaires à choix multiples.

Le projet est gratuit, open source, sans publicité ni abonnement. Licence : [MIT](LICENSE). Les polices Gabarito et Atkinson Hyperlegible sont distribuées sous licence OFL-1.1.

Application publiée : https://alexandrebouttierdev.github.io/fastqcm/

## État du projet

Le socle technique est en place : workspace pnpm, React, TypeScript strict, PWA installable et utilisable hors ligne, contrôles qualité et CI. On peut importer, exporter et jouer des séries dans les modes classique, examen et entraînement. Un guide aide à créer un QCM avec l'IA de son choix. Les modes chronométré et survie, le Builder et l'historique ne sont pas encore développés. Les comptes sont prévus pour la version 2.

Pour l'essayer, choisir « Importer », puis créer un QCM avec une IA ou ouvrir par exemple [complete.json](packages/json-contract/fixtures/v1/valid/complete.json).

## Démarrage

Prérequis : Node.js 24.15 ou supérieur.

```bash
corepack enable
pnpm install
pnpm dev
```

`pnpm check` exécute les contrôles qualité. Voir le [guide de démarrage](docs/DEVELOPMENT_SETUP.md).

## Documentation

La documentation de référence se trouve dans [docs/README.md](docs/README.md).

- [Cahier des charges général](docs/CAHIER_DES_CHARGES.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Modèle de données](docs/DATABASE.md)
- [Sécurité et politiques RLS](docs/RLS.md)
- [Format JSON des QCM](docs/JSON_SCHEMA.md)
- [Règles pour les IA externes](docs/regles_prompt.md)
- [Synchronisation hors ligne](docs/SYNC.md)
- [Moteur métier et modes de jeu](docs/GAME_ENGINE.md)
- [Stratégie de tests](docs/TESTING.md)
- [Politique de sécurité](docs/SECURITY.md)
- [CI/CD et déploiement](docs/DEPLOYMENT.md)
- [Démarrage du développement](docs/DEVELOPMENT_SETUP.md)
- [Guide de contribution](docs/CONTRIBUTING.md)
- [Instructions pour les agents de développement](AGENTS.md)
- [Historique des versions](CHANGELOG.md)

## Principes non négociables

- Architecture frontend Feature-First.
- Aucune logique métier dans les vues.
- Les hooks React adaptent les services métier à l'interface.
- Le moteur QCM et le moteur de synchronisation sont indépendants de React.
- Aucun accès Supabase direct depuis les vues ou composants de présentation.
- IndexedDB avec Dexie.js pour le stockage local.
- Compte facultatif : sans compte, les données restent dans le navigateur.
- Supabase comme stockage cloud central des comptes, sans synchronisation temps réel.
- Isolation stricte des comptes par Row Level Security (RLS).
- Échange des questionnaires uniquement par fichiers JSON.
- Français uniquement pour la première version.

## Statut

Les documents constituent la base de conception. Les éléments marqués **À arbitrer** ou **À spécifier** ne doivent pas être inventés par un agent de développement : ils doivent être résolus avant l'implémentation concernée.
