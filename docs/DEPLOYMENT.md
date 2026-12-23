# Environnements, CI/CD et déploiement

## 1. Hébergement cible

- PWA : Vercel ([ADR-0022](DECISIONS/ADR-0022-publication-sur-vercel.md)), et une copie sur GitHub Pages ([ADR-0015](DECISIONS/ADR-0015-publication-github-pages.md)).
- Backend : Supabase Cloud.
- Code : GitHub.
- CI/CD : GitHub Actions.
- Adresse officielle : https://fastqcm.vercel.app/.
- Ancienne adresse, toujours publiée : https://alexandrebouttierdev.github.io/fastqcm/.
- Domaine personnalisé possible, de préférence avant les premiers utilisateurs : leurs données locales sont liées à l'adresse.
- Changer d'adresse impose de mettre à jour les adresses complètes de `apps/web/index.html` (adresse canonique, partage, données structurées) et le test qui les vérifie.

## 2. Environnements

1. Développement local.
2. Tests automatisés.
3. Staging.
4. Production.
5. Environnements éphémères isolés par Pull Request.

Chaque environnement dispose de secrets, configuration et ressources Supabase isolés. Aucun test sur données de production.

Le nombre exact de projets Supabase éphémères dépendra des capacités/coûts. Une instance locale Supabase/PostgreSQL isolée peut servir aux tests de migration si nécessaire.

## 3. GitHub Flow

main protégée, branches courtes feature/fix/refactor/docs, Pull Request obligatoire, CI réussie avant fusion, revue obligatoire, Conventional Commits en français.

## 4. Pipeline PR

- Setup pnpm et installation lockfile.
- Prettier check.
- ESLint.
- TypeScript strict.
- Tests unitaires/intégration.
- Couverture.
- Build.
- Audit dépendances et secrets.
- SonarQube/analyse statique.
- Environnement PostgreSQL/Supabase de test.
- Migrations et vérification RLS.
- Playwright.
- Budgets performance/accessibilité.
- Rapport de validation.

Mutation et charge étendues peuvent être planifiées, mais leurs échecs critiques bloquent une release.

## 5. Environnements éphémères

Pour chaque PR : créer environnement/base isolé, appliquer migrations, charger données synthétiques, exécuter intégration/RLS, supprimer à la fermeture. Jamais de données de production.

## 6. Migrations

SQL versionné dans supabase/migrations. Vérification automatique, test base éphémère, tests RLS/régression, sauvegarde avant migrations sensibles. Documenter rollback ; préférer migration corrective si rollback destructif.

## 7. Livraison

État actuel : un push sur `main` publie directement le site après la réussite de tous les contrôles.

Cible, à arbitrer avec le backend : fusion main → staging automatique → validation → production progressive → surveillance → rollback automatique si critères critiques atteints.

Définir seuils de détection et mécanisme avant activation. Un rollback du frontend ne rend pas automatiquement une migration DB réversible.

## 8. PWA

Téléchargement automatique des nouvelles ressources. Application hors partie/édition, report possible. Protéger queue offline et données locales. Prévoir migrations IndexedDB et compatibilité.

## 9. Secrets

Secrets GitHub Actions et variables propres à chaque environnement. Service-role key exclusivement serveur. Rotation/révocation documentées. Détection secrets en CI.

## 10. Versions

Semantic Versioning MAJOR.MINOR.PATCH, CHANGELOG, version visible dans paramètres, page nouveautés et notification discrète à la première ouverture après mise à jour.

## 11. Reprise

Documenter rollback frontend, migrations correctives, restauration, compatibilité cache PWA, reprise queue sync et contrôles post-incident. Un rollback ne doit pas supprimer les données utilisateur.
