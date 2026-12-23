# FastQcm — Cahier des charges général

- Version : 1.0
- Date : 19 décembre 2026
- Statut : décisions produit consolidées ; détails techniques à compléter
- Produit : Progressive Web App (PWA)
- Dépôt : https://github.com/alexandrebouttierdev/fastqcm
- Licence prévue : MIT

## 1. Présentation et objectifs

FastQcm est une application web progressive permettant de créer, organiser, importer, exporter, gérer et utiliser des questionnaires à choix multiples. Elle permet notamment de conserver durablement des QCM générés avec des IA externes comme ChatGPT, Claude ou Gemini.

Aucune API IA n'est intégrée. L'utilisateur génère son contenu avec l'outil de son choix, puis l'importe avec le format JSON officiel.

Objectifs :
- Centraliser les questionnaires dans une bibliothèque personnelle.
- Faciliter la création manuelle et assistée par IA externe.
- Proposer plusieurs modes de jeu.
- Conserver les tentatives et suivre la progression.
- Fonctionner hors connexion et retrouver ses données sur plusieurs appareils.
- Rester gratuit, open source, sans publicité ni abonnement.

## 2. Principes et périmètre

Principes :
1. Les données appartiennent à l'utilisateur.
2. Chaque compte possède une bibliothèque strictement privée. Le compte est facultatif.
3. Les questionnaires s'échangent uniquement par fichiers JSON.
4. Supabase est le stockage cloud central ; IndexedDB conserve une copie locale, ou l'unique exemplaire sans compte.
5. Pas de synchronisation temps réel.
6. Le moteur métier est indépendant de React.
7. Aucune logique métier dans les vues.
8. Français uniquement au lancement.

Inclus : mode sans compte, authentification, profil, bibliothèque, thèmes/sous-thèmes, Builder, import/export JSON, générateur de prompts, versions, cinq modes de jeu, résultats, historique, XP, niveaux, records, progression, favoris, collections, révision, statistiques, offline, synchronisation, sauvegardes, restauration, préférences et aide.

Exclus : IA intégrée, publicités, abonnement, premium, réseau social, partage par lien, profils publics, collaboration, classement mondial, messagerie, médias dans les questions au MVP, export des statistiques, application native et internationalisation.

## 3. Bibliothèque

Hiérarchie fixe : **Thèmes → Sous-thèmes → Séries de QCM**.
- Un thème contient plusieurs sous-thèmes.
- Un sous-thème appartient à un seul thème, sans niveau supplémentaire.
- Une série appartient à un seul sous-thème.
- Deux thèmes, ou deux sous-thèmes d'un même thème, ne portent pas le même nom, sans tenir compte des majuscules.
- Archiver un élément masque son contenu sans le modifier.

L'utilisateur peut créer, modifier, archiver, restaurer, déplacer et fusionner thèmes et sous-thèmes. Les séries peuvent être créées, modifiées, dupliquées, archivées, restaurées, déplacées et exportées. Actions en masse : sélection, archivage, restauration, déplacement, suppression définitive après confirmation et export multi-séries.

Disponible aujourd'hui : modifier une série, la déplacer, l'exporter, la mettre à la corbeille et la restaurer ([ADR-0020](DECISIONS/ADR-0020-gestion-de-la-bibliotheque-et-sons.md)), ou la supprimer définitivement depuis la corbeille, avec ses parties ([ADR-0021](DECISIONS/ADR-0021-suppression-definitive-d-une-serie.md)).

La bibliothèque propose une vue liste et une vue cartes, recherche, filtres et tris. Recherche : titre, description, thème, sous-thème, difficulté, types, durée, nombre de questions, dates, progression et maîtrise. Tri : alphabétique, création, modification, difficulté, nombre de questions, dernière utilisation, meilleur score et progression.

## 4. Création et Builder

Types : réponse unique, réponses multiples, Vrai/Faux. Questions et réponses textuelles uniquement.

Une question comporte un identifiant, un intitulé, un type, 2 à 8 réponses, les bonnes réponses, une explication facultative, zéro ou plusieurs catégories, une étiquette facultative « Question difficile », un barème et des pénalités éventuelles.

Paramètres de série : titre, description, difficulté globale (facile/moyen/difficile), ordre et mélange des questions, ordre et mélange des réponses, chronomètre par question ou par série, explications, barème, seuil de réussite, catégories et paramètres de jeu. La difficulté est définie au niveau de la série.

Barème hybride : un point par défaut par question ; points et pénalités personnalisables par question ; seuil de réussite configurable. Les règles d'arrondi, de score négatif, de correction partielle et de normalisation sont définies dans [JSON_SCHEMA.md § 4](JSON_SCHEMA.md).

Le Builder propose :
- Vue tableau éditable de type tableur pour les modifications rapides.
- Vue détaillée pour réponses, bonnes réponses, explications, catégories et barème.

Les brouillons vides ou incomplets sont enregistrables mais non jouables. Statuts : brouillon, en révision, jouable, archivée. La validation technique est automatique et liste erreurs/manquants ; l'utilisateur confirme ensuite la validation pédagogique.

Toute modification importante d'une série jouable crée une nouvelle version en révision. L'ancienne reste jouable jusqu'à validation de la nouvelle.

## 5. Import/export JSON et générateur IA

JSON est le seul format d'échange. Le fichier contient version du schéma, identifiant de série, métadonnées, paramètres, questions, réponses, bonnes réponses, explications et barèmes.

Import : sélection, contrôle type/taille, parsing, identification de version, migration éventuelle, validation stricte, détection des doublons, prévisualisation, rapport d'erreurs/avertissements, confirmation puis enregistrement ou ouverture dans le Builder. Aucune correction automatique. Doublons : ignorer, remplacer ou importer comme copie, selon le cas ([ADR-0014](DECISIONS/ADR-0014-bibliotheque-locale.md)). Un import exige un sous-thème de destination ; sa confirmation vaut validation pédagogique et rend la série jouable.

Limites : fichier 10 Mo ; 250 questions par série ; 2 à 8 réponses ; question 2 000 caractères ; réponse 1 000 caractères ; explication 5 000 caractères.

Les anciens formats pris en charge sont migrés avec rapport et tests. L'export d'une série contient les données nécessaires pour la reconstruire, sans données personnelles de compte ni historique.

« Importer / Créer » propose deux chemins : choisir un fichier `.json`, ou créer un QCM avec une IA externe en trois étapes guidées : décrire, envoyer la demande copiée, rapporter le fichier ou la réponse ([ADR-0018](DECISIONS/ADR-0018-import-guide-et-demande-ia.md)).

Le générateur IA est accessible depuis bibliothèque, Builder et espace dédié. Mode rapide : titre, thème, difficulté, nombre de questions, chronomètre. Mode avancé : paramètres du Builder. Aucune API IA.

Le fichier regles_prompt.md est la référence officielle versionnée dans GitHub, distribué et mis en cache offline. URL : https://fastqcm.vercel.app/regles_prompt.md. Pas d'éditeur de règles dans l'application.

## 6. Versions et historique

Toute modification importante crée une nouvelle version. Conservation illimitée. Chaque tentative référence la version exacte jouée. Fonctions : consulter, comparer, restaurer sous forme d'une nouvelle version en révision, journaliser date/heure, auteur, type, éléments et valeurs avant/après.

Undo/redo uniquement pendant la session Builder : Ctrl+Z/Ctrl+Y et Cmd+Z/Cmd+Shift+Z.

## 7. Modes de jeu

1. **Classique** : une question à la fois, sans retour ; réponses définitives et correction à la fin ([ADR-0016](DECISIONS/ADR-0016-mode-classique.md)).
2. **Examen** : correction à la fin, navigation libre et modification avant la remise de la copie ([ADR-0017](DECISIONS/ADR-0017-modes-examen-et-entrainement.md)).
3. **Entraînement** : une question à la fois, sans retour ; correction immédiate ([ADR-0017](DECISIONS/ADR-0017-modes-examen-et-entrainement.md)).
4. **Chronométré** : temps limité par question ou total.
5. **Survie** : fin de partie après une mauvaise réponse.

Avant partie : jouer toute la série ou choisir un nombre, mélanger, filtrer catégories/types, répartir librement/défini/équilibré, activer/désactiver le chronomètre et ajuster temporairement les paramètres. Ces réglages ne modifient pas la série persistante.

Pendant partie : navigation libre selon le mode, retour, modification permise, marquage « à revoir », indicateurs répondu/non répondu/marquée. Réponse unique et Vrai/Faux validées automatiquement ; réponses multiples avec bouton Valider, sauf en examen où chaque choix est enregistré aussitôt. Passage suivant automatique ou manuel selon le mode.

Pause : suspendre le chrono et sauvegarder. Reprise : restaurer réponses, progression et temps restant. Une tentative abandonnée reste conservée comme interrompue, sans score final. Les questions sans réponse et expirations sont traitées selon le mode.

## 8. Résultats, historique et gamification

Résultats : score, pourcentage, correction détaillée, explications, XP gagnés, progression, records personnels et statistiques de session. Rejouer une tentative réutilise la même version et crée une nouvelle tentative indépendante.

Historique chronologique : date, série, version, mode, score, réponses, corrections ; comparaison des tentatives et évolution score/temps/taux de réussite. Conservation illimitée.

XP : par bonne réponse, bonus au seuil de réussite et bonus de record personnel. Historique XP. Profil : pseudonyme, avatar, niveau, XP, progression globale, taux de réussite et séries terminées. Maîtrise par thème/sous-thème/série : découverte, en cours, maîtrisé. Aucun classement mondial ou entre amis.

Mascotte originale réagissant aux bonnes/mauvaises réponses, fins de partie, XP, niveaux et records ; apparence indépendante du niveau.

Révision intelligente selon résultats, erreurs récurrentes, ancienneté et maîtrise. Mode dédié aux questions ratées de plusieurs séries, filtres thème/sous-thème/période. Favoris de séries et questions ; collections personnalisées de séries/questions, utilisables pour réviser.

## 9. Statistiques et dashboard

Statistiques consultables dans l'application, sans export : globales, thème, sous-thème, série, question. Indicateurs : taux de réussite, erreurs fréquentes, temps moyen, tentatives et évolution. Graphiques : courbes, histogrammes, circulaires, cartes progression, comparatifs et filtres de période.

Widgets du dashboard : niveau/XP, progression globale, dernières activités, séries récentes, réussite, temps de jeu, tentatives, records, calendrier, séries à réviser, maîtrise. Widgets activables, désactivables, réorganisables ; une disposition personnalisée et restauration par défaut.

## 10. Authentification et appareils

**Prévu pour la version 2.** La version 1 fonctionne uniquement sans compte : ni connexion, ni transfert, ni synchronisation (§ 12).

Compte facultatif. Sans compte, toutes les fonctions sont disponibles sauf la synchronisation, l'usage sur plusieurs appareils, la sauvegarde en ligne et la gestion des sessions. Les données restent dans le navigateur, dans un espace unique sans mot de passe ; l'utilisateur est averti du risque de perte et invité à exporter ses séries.

À la création d'un compte, le transfert des séries et tentatives est proposé, jamais automatique ; les données locales ne sont effacées qu'après un transfert réussi. À la connexion à un compte existant, les bibliothèques restent séparées et l'utilisateur choisit. Voir l'[ADR-0013](DECISIONS/ADR-0013-mode-sans-compte.md).

Avec compte, Supabase Auth : e-mail/mot de passe, Google OAuth, Apple OAuth. Vérification e-mail, récupération mot de passe, profil modifiable, session persistante et renouvellement automatique. Nombre d'appareils illimité ; liste des sessions et déconnexion distante.

## 11. Architecture et technologies

Frontend : React, TypeScript, Vite, Tailwind CSS, Zustand, TanStack Query, React Hook Form, Zod, Phaser.js, Dexie.js, Workbox, Playwright.

Backend : Supabase PostgreSQL, Auth, Storage si nécessaire et Edge Functions pour traitements spécifiques. Hébergement : Vercel + Supabase Cloud, avec une copie sur GitHub Pages ([ADR-0022](DECISIONS/ADR-0022-publication-sur-vercel.md)). Code : GitHub. CI/CD : GitHub Actions.

Architecture Feature-First. Hooks métier dans chaque feature ; hooks génériques dans src/hooks/. Composants propres aux features dans leurs dossiers ; UI générique dans src/components/ui/ ; layout partagé dans src/components/layout/.

Flux : Hooks → Cas d'usage → Repositories → Sources de données locale ou Supabase. Interfaces et implémentations séparées. Aucun appel Supabase dans les vues. Zod centralisé. Erreurs typées par domaine, Result explicite, gestion centralisée, logs structurés, Bugsnag.

Moteur métier indépendant de React ; hooks adaptateurs ; Phaser réservé au visuel. Moteur de synchronisation indépendant de React.

## 12. Offline et synchronisation

IndexedDB via Dexie derrière une abstraction de stockage, repositories locaux et migrations. Consulter, créer, modifier et jouer offline.

Supabase est la source cloud centrale. Récupération à l'ouverture et à la demande. Pas de realtime ni de sync périodique. Les modifications offline sont en queue persistante puis envoyées au retour de connexion.

Moteur : opérations idempotentes, détection conflits, sauvegarde préalable, retry backoff exponentiel, relance manuelle, historique et conservation des changements. Aucun écrasement silencieux. En conflit, préserver les versions, montrer les différences et demander le choix utilisateur.

États : local, en attente, en cours, synchronisé, erreur, conflit. Centre de synchronisation avec historique, détails, dernière synchro, diagnostic, recommandations, relance et rapport anonymisé.

Déconnexion : avertir si changements non sync, proposer sync, conserver la session si échec ; après confirmation, nettoyer les données du compte, brouillons, données personnelles locales, sessions et jetons. Conserver préférences globales. Proposer export avant suppression locale.

## 13. Sauvegardes, suppression et RGPD

Sauvegarde quotidienne et avant modifications importantes ; rétention visée 30 quotidiennes + 12 mensuelles, sous réserve du plan Supabase. Distinguer backups natifs fournisseur et exports logiques applicatifs.

Restauration complète/sélective avec prévisualisation, sauvegarde de sécurité, confirmation, gestion conflits/doublons.

Export RGPD JSON : profil, bibliothèque, tentatives, progression, XP, favoris, collections, statistiques. Soft delete, archivage distinct, restauration, suppression définitive confirmée. Suppression compte : suppression données personnelles et locales, anonymisation des historiques conservés selon obligations applicables, nettoyage sessions/jetons.

## 14. Interface, accessibilité et PWA

Identité ludique/colorée originale. Gestion épurée ; jeu immersif. Thèmes clair/sombre/auto, palettes, taille texte, densité, sons et animations configurables. Préférences synchronisées quand pertinent, certains réglages par appareil.

Sons discrets désactivables, sans musique. Respect prefers-reduced-motion et option manuelle. Responsive smartphone/tablette/ordinateur, portrait/paysage. Objectif WCAG 2.2 AA renforcé.

PWA installable. Chrome/Safari prioritaires ; Firefox/Edge secondaires. Cible deux dernières versions majeures, détection des fonctions non supportées et fallback si possible. Mise à jour téléchargée automatiquement, appliquée hors partie/édition, report possible ; protéger queue offline.

La page publique porte un titre, une description, une adresse canonique, des données structurées et une image de partage. Rien de ce que l'utilisateur crée n'y figure.

## 15. Sécurité et confidentialité

RLS isole les comptes. Validation stricte, limite import, anti-abus, limitation tentatives login, CAPTCHA après échecs, audits dépendances, détection secrets, tests OWASP/RLS/auth, fuzzing et tests d'intrusion automatisés.

Collecte minimale, aucun tracking publicitaire/comportemental externe. Fréquentation mesurée par Vercel Web Analytics, sans cookie ni accord préalable, sur le site Vercel seulement ([ADR-0024](DECISIONS/ADR-0024-mesure-de-toutes-les-visites.md)). Toute autre statistique reste facultative, avec consentement explicite désactivé par défaut et retrait possible. CGU et politique confidentialité accessibles ; version/date d'acceptation conservées.

## 16. Observabilité et support

Logs structurés debug/info/warn/error, centralisation, historique, corrélation, alertes et rétention. Ne jamais journaliser mots de passe, jetons ou contenu privé.

Bugsnag pour erreurs frontend, exceptions non interceptées, sync et régressions ; filtrage données sensibles, environnements dev/prod distincts. Pas de page publique de statut ni d'alertes e-mail supplémentaires. Support par adresse e-mail. Centre sync avec diagnostic et rapport anonymisé.

## 17. Tests, qualité et performance

Tests unitaires, intégration, Property-Based, scénarios limites, mutation, E2E Playwright, multi-navigateurs, mobile, PWA/offline, charge, résistance réseau et sécurité.

Couverture : 80 % globale ; 95 % moteur métier et composants critiques. CI : TypeScript strict, ESLint, Prettier, tests, audit, secrets, migrations, RLS, SonarQube, couverture, build, accessibilité et budgets de performance.

Dependabot et Renovate, lockfile pnpm, mises à jour testées. Lighthouse, Core Web Vitals, monitoring frontend/Supabase/sync, budgets bloquants. Pagination, virtualisation, lazy loading, code splitting, maîtrise CPU/mémoire et mode performance.

## 18. CI/CD et environnements

Environnements : local, tests automatisés, staging, production, éphémères par PR. Secrets et Supabase isolés. Aucun test sur données de production.

Migrations SQL versionnées, testées sur bases éphémères, vérifiées avant fusion et production. GitHub Flow : main protégée, branches courtes, PR obligatoire, CI avant fusion. Staging automatique, validation avant production, déploiement progressif, surveillance, rollback automatique sur régression critique.

Dépôt public, licence MIT, contributions par PR et revue. Conventional Commits en français, code anglais, commentaires/docs français, Semantic Versioning et changelog.

## 19. Travail avec Codex et livraison

AGENTS.md contient les règles permanentes et chaque domaine peut avoir ses instructions. Pour toute tâche importante : lire spécifications/ADR, examiner code, proposer un plan, travailler par petites étapes, tester et documenter. Modification architecturale importante soumise à validation.

Chaque module : tests automatisés, vérification manuelle, critères d'acceptation, rapport, preuves et anomalies restantes.

Développement par phases techniques et modules fonctionnels verticaux. Le choix est de développer toutes les fonctionnalités avant la première publication publique, pas de MVP limité.

## 20. Points restant à spécifier

Ne pas inventer : formule XP/niveaux ; noms identiques créés sur deux appareils ; suppression définitive de thèmes et leur fusion ; sort des XP et des séries déjà présentes lors du transfert vers un compte ; algorithme maîtrise/révision ; durées exactes des chronos ; fusion des conflits par entité ; rétention soft delete ; seuils performance ; seuils rollback ; faisabilité rétention backups selon plan Supabase ; mécanisme exact environnements éphémères.
