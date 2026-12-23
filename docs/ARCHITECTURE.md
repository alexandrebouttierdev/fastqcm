# Architecture technique

## 1. Objectifs et stack

Séparer présentation, logique applicative, domaine et accès aux données. Le moteur QCM et le moteur de synchronisation sont indépendants de React et testables sans navigateur.

| Domaine | Technologie |
|---|---|
| UI | React + TypeScript |
| Build | Vite |
| CSS | Tailwind CSS |
| État UI | Zustand |
| État serveur | TanStack Query |
| Formulaires | React Hook Form |
| Validation | Zod |
| Gameplay visuel | Phaser.js |
| Stockage local | IndexedDB + Dexie.js |
| PWA | Workbox |
| Backend | Supabase |
| Base cloud | PostgreSQL |
| Auth | Supabase Auth |
| E2E | Playwright |
| Erreurs | Bugsnag |
| Statistiques de visite | Vercel Web Analytics, avec accord |
| Qualité | ESLint, Prettier, SonarQube |
| Packages | pnpm |

Les versions sont verrouillées par `pnpm-lock.yaml` ; voir [ADR-0009](DECISIONS/ADR-0009-outillage-et-ci.md).

## 2. Règles de dépendance

Flux cible : View → Feature Hook → Use Case/Application Service → Repository Interface → Repository Implementation → Local ou Supabase Data Source.

- Les vues ne contiennent ni logique métier ni accès données.
- Hooks spécifiques dans leur feature ; hooks transverses dans src/hooks/.
- Services applicatifs orchestrent les cas d'usage.
- Le domaine ne dépend ni de React, DOM, Supabase, Dexie ni Phaser.
- Repositories exposent des contrats stables.
- Erreurs typées par domaine et résultat explicite de type Result.
- Les interfaces et implémentations sont séparées.

## 3. Arborescence monorepo cible

La structure en workspace est validée par [ADR-0007](DECISIONS/ADR-0007-monorepo-et-frontieres.md). Les dossiers et packages ci-dessous sont créés avec leur premier contenu ; `apps/web`, `packages/domain`, `packages/application`, `packages/data` et `packages/json-contract` existent.

~~~text
fastqcm/
├── apps/
│   └── web/
│       ├── public/
│       │   ├── icons/
│       │   └── regles_prompt.md
│       └── src/
│           ├── app/                 # providers, router, config
│           ├── features/
│           │   ├── auth/
│           │   ├── dashboard/
│           │   ├── library/
│           │   ├── themes/
│           │   ├── builder/
│           │   ├── import-export/
│           │   ├── ai-prompt-generator/
│           │   ├── gameplay/
│           │   ├── results/
│           │   ├── attempts/
│           │   ├── revision/
│           │   ├── favorites/
│           │   ├── collections/
│           │   ├── statistics/
│           │   ├── profile/
│           │   ├── settings/
│           │   ├── sync-center/
│           │   ├── archives/
│           │   └── help/
│           ├── components/
│           │   ├── ui/
│           │   └── layout/
│           ├── hooks/
│           ├── lib/
│           ├── styles/
│           └── main.tsx
├── packages/
│   ├── domain/                      # QCM, gameplay, progression
│   ├── application/                 # use cases et ports
│   ├── data/                        # repositories locaux/cloud
│   ├── sync-engine/
│   ├── json-contract/
│   └── testing/
├── supabase/
│   ├── migrations/
│   ├── functions/
│   ├── seed.sql
│   └── config.toml
├── docs/
├── .github/
│   ├── workflows/
│   ├── ISSUE_TEMPLATE/
│   └── PULL_REQUEST_TEMPLATE.md
├── scripts/
├── pnpm-workspace.yaml
├── package.json
├── AGENTS.md
└── README.md
~~~

## 4. Responsabilités

### Domaine
TypeScript pur : entités, value objects, invariants, calculs, transitions, validation métier et erreurs métier. Aucun framework ni accès réseau.

### Application
Cas d'utilisation, orchestration, ports et interfaces de repositories.

### Data
Repositories Dexie, repositories Supabase, DTO, mappers, adaptateurs et migrations IndexedDB.

### Sync engine
Queue persistante, idempotence, retry, conflits et historique. Aucune dépendance React.

### Frontend
Vues, composants, hooks, état d'interface, navigation, PWA et intégration Phaser.

## 5. Phaser

Phaser est limité aux animations, feedback et interactions ludiques. Le score, les chronomètres métier et les transitions d'état restent dans le moteur TypeScript. Il est confiné au calque `features/attempt/effects` (ADR-0019).

## 6. État applicatif

- Zustand : état UI/client transversal.
- TanStack Query : état serveur et orchestration requêtes.
- Dexie : persistance métier locale et queue offline.
- Domaine : source de vérité des règles métier.

TanStack Query ne remplace ni IndexedDB ni la queue durable.

## 7. Erreurs et observabilité

Erreurs typées, résultat explicite, gestion centrale, logs structurés et Bugsnag filtré. Ne jamais transmettre de données personnelles sensibles.

## 8. Ordre de réalisation

1. Monorepo, conventions et CI.
2. Domaine pur et tests.
3. Première tranche verticale.
4. Schéma Supabase et repositories.
5. Stockage local et synchronisation.
6. Features UI.
7. Validation complète de chaque module.

## 9. À arbitrer

- Routage.

Arbitré : workspace, packages et assemblage des dépendances (ADR-0007), contrat Result (ADR-0008), tests unitaires (ADR-0009), tests property-based (ADR-0011), tests de mutation (ADR-0012).
