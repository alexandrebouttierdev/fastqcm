# Guide de contribution

## 1. Principes

Les contributions externes sont acceptées par Pull Request. Toute contribution est soumise à revue et CI. Respect obligatoire des spécifications, de l'architecture et de la confidentialité.

## 2. Conventions

- Code : anglais.
- Commentaires et documentation : français.
- Commits : Conventional Commits avec description française.
- Formatage : Prettier.
- Lint : ESLint.
- TypeScript strict.

Exemples :
- feat: ajouter le filtre par catégorie
- fix: corriger la reprise du chronomètre
- docs: préciser le contrat JSON
- test: couvrir les conflits de synchronisation
- refactor: isoler le calcul du score

## 3. GitHub Flow

1. Ouvrir ou choisir une issue.
2. Créer une branche courte depuis main.
3. Développer une modification ciblée.
4. Ajouter/adapter les tests.
5. Mettre à jour la documentation.
6. Exécuter les contrôles locaux.
7. Ouvrir une PR.
8. Répondre aux retours et attendre la revue.
9. Fusionner seulement si les contrôles requis passent.

Noms suggérés : feature/*, fix/*, refactor/*, docs/*.

## 4. Pull Request

Décrire problème, solution, choix techniques, tests exécutés, impacts données/sécurité/accessibilité/performance, documentation et limites restantes.

Changement architectural important : ADR et validation préalable.

## 5. Architecture

- Feature-First.
- Pas de métier dans les vues.
- Hooks métier dans leur feature.
- Hooks génériques dans src/hooks/.
- UI générique dans src/components/ui/.
- Layout dans src/components/layout/.
- Pas d'appel Supabase dans les vues.
- Accès données via repositories.
- Moteurs QCM et sync indépendants de React.
- Phaser réservé au visuel.
- Zod centralisé.

## 6. Qualité et tests

Toute fonctionnalité possède des tests adaptés. Les seuils de couverture et contrôles CI sont obligatoires. Tests avec données synthétiques, jamais production.

## 7. Sécurité

Ne jamais commiter secrets, clés, tokens, données personnelles, exports réels ou logs privés. Toute table exposée inclut RLS et tests multi-utilisateurs.

## 8. Documentation et ADR

Mettre à jour les documents concernés. ADR requis pour changements d'architecture, persistance, sécurité, contrat JSON, sync ou conventions globales.

## 9. Code de conduite

Échanges respectueux, constructifs et centrés sur le projet. Harcèlement, discrimination et divulgation de données privées interdits.
