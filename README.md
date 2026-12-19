# FastQcm

FastQcm est une application web progressive (PWA) de création, d'organisation, d'importation, d'exportation et de lecture de questionnaires à choix multiples.

Le projet est gratuit, open source, sans publicité ni abonnement. Licence prévue : MIT.

## État du projet

Le dépôt accueille actuellement la formalisation du produit et de son architecture. Les documents décrivent les décisions validées et distinguent explicitement les points restant à spécifier avant implémentation.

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
- Supabase comme stockage cloud central, sans synchronisation temps réel.
- Isolation stricte des comptes par Row Level Security (RLS).
- Échange des questionnaires uniquement par fichiers JSON.
- Français uniquement pour la première version.

## Statut

Les documents constituent la base de conception. Les éléments marqués **À arbitrer** ou **À spécifier** ne doivent pas être inventés par un agent de développement : ils doivent être résolus avant l'implémentation concernée.
