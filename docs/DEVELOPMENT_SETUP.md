# Démarrage du développement

## Prérequis

- Node.js 24.15 ou supérieur.
- Corepack, qui installe la version de pnpm déclarée dans `package.json`.

## Installation

```bash
corepack enable
pnpm install
pnpm dev
```

L'application s'ouvre sur http://localhost:5173/fastqcm/, le même chemin que sur GitHub Pages. Aucune variable d'environnement n'est requise.

## Commandes

| Commande | Rôle |
|---|---|
| `pnpm dev` | Serveur de développement, sans service worker |
| `pnpm check` | Formatage, lint, types, tests avec couverture et build |
| `pnpm test:watch` | Tests en continu |
| `pnpm build` puis `pnpm preview` | Application de production avec service worker |
| `pnpm test:mutation` | Vérifie que les tests de `packages/domain` détectent des erreurs introduites volontairement |
| `pnpm test:e2e` | Test de la PWA ; nécessite un build récent |
| `pnpm audit:dependencies` | Vulnérabilités élevées et critiques |
| `pnpm format` | Mise en forme |

Avant le premier test de bout en bout :

```bash
pnpm --filter @fastqcm/web exec playwright install --no-shell chromium
```

## Variables d'environnement

Copier `apps/web/.env.example` en `apps/web/.env.local`. Le fichier décrit chaque variable.

- Les variables `VITE_*` sont intégrées au code public : elles ne contiennent jamais de secret.
- Une valeur invalide interrompt `pnpm dev` et `pnpm build`, en citant la variable mais pas sa valeur.
- Une clé Supabase de type secret ou `service_role` est refusée.
- `VITE_APP_ENV` distingue staging et production, tous deux construits en mode production.

## Organisation du code

- `apps/web/src/main.tsx` : racine de composition.
- `apps/web/src/app` : configuration, assemblage et mise à jour de la PWA.
- `apps/web/src/features` : une feature par dossier, avec ses composants et hooks.
- `apps/web/src/components`, `hooks` et `lib` : éléments génériques.
- `packages/domain` : TypeScript pur, dont le moteur de score.
- `packages/application` : cas d'usage et interfaces de stockage.
- `packages/data` : Dexie et Supabase.
- `packages/json-contract` : lecture, validation, comparaison et export des fichiers de séries.

Les dépendances autorisées sont décrites dans [ADR-0007](DECISIONS/ADR-0007-monorepo-et-frontieres.md) et vérifiées par ESLint.

## Éléments temporaires

`features/system-status`, `Button`, `PageShell`, `ErrorScreen`, `UpdatePrompt` et les icônes seront remplacés après validation des maquettes.

La base locale de l'espace sans compte contient les tables de la bibliothèque et des parties, utilisées par les écrans d'essai temporaires (`apps/web/src/features/library` et `features/attempt`). Les tables suivantes et la file de synchronisation seront ajoutées par de nouvelles versions. Le client Supabase est prêt mais n'est pas encore utilisé.
