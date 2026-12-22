# ADR-0013 — Mode sans compte

- Statut : accepté
- Date : 2026-12-22

## Contexte

Le cahier des charges imposait un compte. L'application doit aussi servir à ceux qui n'en veulent pas, avec des données conservées uniquement dans leur navigateur.

## Décision

1. **Compte facultatif.** Sans compte, les données restent dans IndexedDB, y compris après la fermeture du navigateur. Rien n'est envoyé à Supabase.
2. **Fonctions.** Toutes sont disponibles, sauf la synchronisation, l'usage sur plusieurs appareils, la sauvegarde en ligne et la gestion des sessions.
3. **Un espace par navigateur.** Il n'a ni identifiant ni mot de passe.
4. **Création d'un compte.** Le transfert des séries et des tentatives est proposé, jamais automatique. Les données locales ne sont effacées qu'après un transfert réussi.
5. **Connexion à un compte existant.** Les deux bibliothèques restent séparées et l'utilisateur choisit. Aucune fusion silencieuse.
6. **Séparation technique.** L'espace sans compte et chaque compte ont leur propre base IndexedDB : `fastqcm-guest` et `fastqcm-account-<user_id>`. Nettoyer un compte à la déconnexion n'atteint donc jamais un autre espace.

L'interface avertit du risque de perte avant la première utilisation, demande au navigateur un stockage durable et rappelle d'exporter les séries en JSON.

## Alternatives écartées

- Comptes anonymes Supabase : les données quitteraient le navigateur.
- Données effacées à la fermeture de l'onglet : une série importée serait perdue à chaque visite.
- Base unique avec une colonne propriétaire : une requête sans filtre mélangerait les espaces.

## Conséquences

Les modèles SQL et JSON sont inchangés : `user_id` n'est attribué qu'au transfert. L'espace sans compte n'alimente aucune file de synchronisation.

Les données peuvent disparaître : nettoyage du navigateur, navigation privée ou suppression automatique, notamment par Safari après une période sans visite. Toute personne utilisant le navigateur peut les lire.

La version 1 fonctionne uniquement sans compte. La connexion, le transfert et la synchronisation sont prévus pour la version 2 (décision du 2026-12-22).

À spécifier avant l'écran de transfert : le sort des XP, que le client ne peut pas s'attribuer dans le cloud, et le traitement d'une série déjà présente dans le compte.
