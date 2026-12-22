# Stockage local et synchronisation

## 1. Décisions

- Offline complet : consulter, créer, modifier et jouer.
- IndexedDB via Dexie.js derrière une abstraction.
- Supabase est le stockage cloud central.
- Pas de synchronisation temps réel ni de polling périodique.
- Récupération cloud à l'ouverture et à la demande.
- Modifications offline envoyées au retour en ligne.
- Aucun écrasement ou perte silencieuse.
- Moteur sync indépendant de React.
- Sans compte : aucune synchronisation ni file d'attente.
- Une version de série est enregistrée localement d'un seul bloc ([ADR-0014](DECISIONS/ADR-0014-bibliotheque-locale.md)).
- Une base IndexedDB par compte et une pour l'espace sans compte ([ADR-0013](DECISIONS/ADR-0013-mode-sans-compte.md)).

## 2. Architecture

Composants conceptuels :
- Base Dexie : données locales et queue.
- Repositories locaux.
- Queue d'opérations persistante.
- Moteur de synchronisation.
- Repositories distants Supabase.
- Détection et résolution de conflits.
- Historique des opérations.

TanStack Query gère le cache/état des requêtes mais ne remplace pas IndexedDB ni la queue.

## 3. Opération durable

Chaque mutation locale doit enregistrer un identifiant unique, entité/identifiant, type d'opération, payload minimal ou référence locale, version de base connue, date, nombre de tentatives, état et clé d'idempotence.

Mutation métier et ajout en queue doivent être atomiques dans une transaction IndexedDB.

## 4. États

local, pending, syncing, synced, error, conflict. L'interface affiche l'état global et un centre de synchronisation détaillé.

## 5. Déclencheurs

- Démarrage : récupérer le cloud et réconcilier la copie locale.
- Retour réseau : traiter les opérations en attente.
- Demande utilisateur : synchronisation/actualisation manuelle.
- Modification : persistance locale immédiate, envoi différé selon le délai d'inactivité défini.

Aucun canal Realtime et aucun polling permanent.

## 6. Idempotence et dépendances

Une opération rejouée ne crée pas de doublon et n'applique pas deux fois ses effets. Les identifiants d'opération et contraintes serveur doivent reconnaître les répétitions.

Respecter les dépendances : thème avant sous-thème, sous-thème avant série, série/version avant tentative qui la référence. Une opération échouée ne doit pas bloquer toutes les opérations indépendantes.

## 7. Conflits

Quand deux appareils modifient une ressource depuis une même version :
1. Détecter la divergence.
2. Préserver les deux états.
3. Créer une sauvegarde avant résolution.
4. Afficher différences et métadonnées.
5. Demander le choix utilisateur.
6. Appliquer la résolution.
7. Journaliser et reprendre la queue.

Aucun last-write-wins silencieux. Les séries versionnées devraient créer des versions distinctes. Les tentatives et XP nécessitent opérations idempotentes et append-only si possible. Les règles exactes par entité restent à définir.

## 8. Erreurs

Retry avec backoff exponentiel, classification et limites à spécifier, relance manuelle, conservation locale, historique, diagnostic automatique, recommandations et export de rapport technique anonymisé.

Ne jamais inclure mot de passe, jeton, contenu privé ou identifiant non nécessaire dans le rapport.

## 9. Centre de synchronisation

Afficher état global, dernière synchronisation, opérations en attente, erreurs/conflits, détail, relance manuelle, diagnostic et rapport anonymisé. Les états restent visibles dans les écrans concernés ; pas de notification in-app supplémentaire.

## 10. Nouvel appareil

Au démarrage, récupérer bibliothèque et historique du compte pour construire/actualiser la copie locale. La pagination, la reprise de téléchargement, le curseur de synchronisation et la stratégie gros volumes sont à spécifier.

## 11. Déconnexion

Si changements non synchronisés : avertir, proposer sync ; en cas d'échec, conserver session et données. Après déconnexion confirmée, nettoyer données locales du compte, brouillons, données personnelles, sessions et jetons ; garder préférences globales. Proposer export avant suppression locale et expliquer les limites navigateur. La base de l'espace sans compte et celles des autres comptes ne sont jamais touchées.

## 12. Tests

Crash/reload, idempotence, perte réseau pendant envoi, réponse serveur perdue, dépendances, backoff, conflits multi-appareils, résolution, déconnexion avec données en attente, isolation des bases locales, transfert depuis l'espace sans compte, nouvel appareil, migration IndexedDB, quota et absence de perte après redémarrage.
