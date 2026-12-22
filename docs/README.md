# Documentation FastQcm

Cette documentation consolide les décisions produit et les spécifications techniques de FastQcm.

## Documents

- [Cahier des charges général](CAHIER_DES_CHARGES.md)
- [Architecture et monorepo](ARCHITECTURE.md)
- [Modèle de données PostgreSQL](DATABASE.md)
- [Sécurité Supabase et RLS](RLS.md)
- [Contrat JSON des QCM](JSON_SCHEMA.md)
- [JSON Schema officiel v1](../schemas/qcm-series.v1.schema.json)
- [Règles pour les IA externes](regles_prompt.md)
- [Stockage local et synchronisation](SYNC.md)
- [Moteur métier et modes de jeu](GAME_ENGINE.md)
- [Stratégie de tests](TESTING.md)
- [Politique de sécurité](SECURITY.md)
- [CI/CD et déploiement](DEPLOYMENT.md)
- [Démarrage du développement](DEVELOPMENT_SETUP.md)
- [Guide de contribution](CONTRIBUTING.md)
- [Instructions Codex et agents](../AGENTS.md)
- [Changelog](../CHANGELOG.md)
- [Architecture Decision Records](DECISIONS/README.md)

## Statut des informations

- **Validé** : décision confirmée pendant la définition du produit.
- **Proposition technique** : traduction technique à confirmer lors de la conception détaillée.
- **À spécifier** : décision ou règle encore manquante.
- **Hors périmètre** : fonctionnalité explicitement exclue.

Les agents ne doivent pas inventer les éléments marqués « À spécifier ». Les décisions structurantes sont consignées dans DECISIONS et toute modification du périmètre doit être validée.

## Maintenance

Toute évolution doit mettre à jour le document concerné. Les exigences doivent être reliées aux issues, critères d'acceptation et tests correspondants.
