# ADR-0009 — Outillage et périmètre initial de la CI

- Statut : accepté
- Date : 2026-12-22

## Contexte

Les versions devaient être fixées à l'initialisation. TESTING.md et DEPLOYMENT.md décrivent un pipeline complet, dont une partie suppose des comptes externes ou du code qui n'existe pas encore.

## Décision

- Node.js 24 et pnpm, avec versions verrouillées.
- TypeScript 6.0 : `typescript-eslint` n'accepte pas encore les versions 6.1 et suivantes.
- Vitest et React Testing Library ; Playwright pour le test de la PWA sur le build de production.
- Couverture bloquante : 80 % globale, 95 % pour `@fastqcm/domain`.
- Dependabot seul pour commencer. Les actions GitHub sont épinglées par empreinte.
- Une dépendance n'est installée qu'avec son premier usage.

La CI contrôle : formatage, lint, types, tests, couverture, build, installabilité, démarrage hors ligne, vulnérabilités élevées ou critiques et secrets.

## Reporté

| Contrôle | Condition d'ajout |
|---|---|
| SonarQube | Création du compte et du jeton |
| Migrations et tests RLS | Première migration Supabase |
| Property-Based et mutation | Première règle du moteur QCM |
| Accessibilité, budgets de performance, autres navigateurs | Premiers écrans issus des maquettes |
| Renovate | Besoin non couvert par Dependabot |

Zustand, TanStack Query, React Hook Form, Phaser et le routeur suivent la même règle. Le choix du routeur reste à arbitrer.

## Conséquences

La CI ne couvre pas encore l'ensemble de TESTING.md § 9. Chaque ligne du tableau doit être traitée au plus tard avec le module concerné.
