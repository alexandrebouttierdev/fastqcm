# Démarrage du développement

## Prérequis

- Node.js 22.12 ou supérieur.
- Corepack.
- pnpm 12.29.0 ou supérieur.

## Installation

```bash
corepack enable
corepack prepare pnpm@12.29.0 --activate
pnpm install
```

Le fichier `pnpm-lock.yaml` doit être généré et commité après la première installation locale afin de rendre les installations reproductibles. En attendant, le workflow CI utilise `--no-frozen-lockfile`.

## Commandes

Depuis la racine :

```bash
pnpm dev
pnpm check
pnpm build
pnpm test
pnpm lint
pnpm format:check
pnpm typecheck
```

## Structure initiale

- `apps/web` : application React/Vite.
- `packages/*` : packages métier et techniques à créer au fur et à mesure des premières tranches verticales.
- `docs` : documentation produit et technique.
- `schemas` : contrats JSON versionnés.
- `supabase` : migrations et configuration à initialiser lors de la tranche données.

## Configuration Supabase

Aucune connexion Supabase n'est activée dans ce socle. Les variables d'environnement et clients seront ajoutés avec la première fonctionnalité d'authentification, sans clé de service dans le frontend.

## Design

L'écran présent est un écran technique temporaire. Il ne constitue pas la direction artistique du produit. Le Design System et les écrans métier seront intégrés après validation des maquettes.
