# Politique de sécurité

## 1. Objectif

Protéger comptes, bibliothèques privées, tentatives, préférences et données personnelles. Le dépôt étant public, aucun secret ni jeu de données utilisateur ne doit y être commité.

## 2. Principes

Défense en profondeur, moindre privilège, RLS systématique, validation client/serveur, secrets hors dépôt et frontend, logs sans données sensibles, dépendances auditées, environnements isolés, sauvegardes et restaurations testées.

## 3. Authentification

Supabase Auth : e-mail/mot de passe, Google et Apple. Vérification e-mail, récupération mot de passe, renouvellement auto. Limiter les tentatives et déclencher CAPTCHA après échecs selon configuration.

Le compte est facultatif. Sans compte, rien n'est envoyé à Supabase, mais toute personne utilisant le navigateur peut lire les données : l'interface doit le signaler. Les autres sites publiés sous le même domaine GitHub Pages partagent aussi ce stockage ([ADR-0015](DECISIONS/ADR-0015-publication-github-pages.md)).

## 4. Données et RLS

Toutes les données utilisateur exposées sont isolées par RLS. Les policies couvrent opérations CRUD et relations parent/enfant. Tests multi-comptes obligatoires. Service-role key exclusivement côté serveur.

## 5. Validation

Zod centralisé et contraintes SQL. Limite import 10 Mo, limites de questions/réponses/caractères. Rejet JSON invalide, aucun contenu importé exécuté, texte brut uniquement et protection anti-abus.

## 6. Chaîne logicielle

Lockfile pnpm, audit dépendances, Dependabot, Renovate, ESLint, TypeScript strict, SonarQube, détection secrets, analyse statique, fuzzing, OWASP et revue PR.

## 7. Blocage CI

Les vulnérabilités critiques et élevées bloquent fusion et déploiement. Toute exception doit être justifiée, limitée dans le temps, approuvée et liée à une issue.

## 8. Bugsnag et logs

Bugsnag pour erreurs frontend, exceptions non interceptées, erreurs sync et régressions. Environnements dev/prod distincts. Filtrer mots de passe, tokens, cookies, e-mails non nécessaires, contenu QCM, payloads d'import et données personnelles.

Configuration retenue : ni session, ni fil d'Ariane, ni adresse IP, ni identifiant persistant ; paramètres d'URL, causes chaînées et messages d'erreurs inconnues retirés avant envoi. Sans clé Bugsnag, rien n'est transmis.

Logs debug/info/warn/error avec identifiants de corrélation non sensibles. Pas de payload complet par défaut.

## 9. Confidentialité

Collecte minimale. Pas de tracking publicitaire/comportemental externe. Fréquentation mesurée par Vercel Web Analytics, sans cookie ni accord préalable, sur le site Vercel seulement ([ADR-0024](DECISIONS/ADR-0024-mesure-de-toutes-les-visites.md)). Toute autre statistique reste facultative, avec consentement explicite désactivé par défaut et retrait possible. Export et suppression accessibles.

## 10. Sauvegardes

Sauvegardes quotidiennes et avant changements importants. Rétention visée 30 quotidiennes + 12 mensuelles sous réserve du plan fournisseur. Tester les restaurations.

## 11. Signalement

Ne pas publier de détails exploitables dans une issue publique. Activer un canal privé GitHub Security Advisories lorsque possible ; sinon documenter un contact sécurité avant publication.

## 12. Incident

Qualifier gravité et périmètre, limiter l'exposition, corriger, évaluer obligations légales de notification, documenter cause et prévention, ne pas exposer de données privées dans le rapport public.
