# Supabase Row Level Security

## 1. Objectif

Un compte ne peut lire, créer, modifier ou supprimer que ses propres données. Il n'existe aucun partage de bibliothèque entre comptes.

## 2. Règles obligatoires

1. Activer RLS sur chaque table exposée via l'API.
2. Utiliser auth.uid() comme identité du propriétaire.
3. Définir policies SELECT, INSERT, UPDATE et DELETE.
4. Vérifier la propriété des relations parent/enfant.
5. Ne jamais faire confiance au user_id envoyé par le client.
6. Ne jamais exposer la service-role key au navigateur.
7. Tester les policies avec plusieurs comptes distincts.
8. Contrôler les fonctions privilégiées et Edge Functions.

## 3. Exemple indicatif

~~~sql
alter table public.themes enable row level security;

create policy "users_select_own_themes"
on public.themes for select to authenticated
using (user_id = (select auth.uid()));

create policy "users_insert_own_themes"
on public.themes for insert to authenticated
with check (user_id = (select auth.uid()));

create policy "users_update_own_themes"
on public.themes for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "users_delete_own_themes"
on public.themes for delete to authenticated
using (user_id = (select auth.uid()));
~~~

Cet exemple ne suffit pas pour les tables enfant : chaque policy doit valider la propriété du parent.

## 4. Sécurité des relations

- Série → sous-thème du même utilisateur.
- Sous-thème → thème du même utilisateur.
- Question → version appartenant à une série du même utilisateur.
- Tentative → série/version du même utilisateur.
- Favori/collection → ressource du propriétaire.

Utiliser contraintes SQL, clés étrangères composites si pertinentes, fonctions de contrôle ou policies testées. RLS ne remplace pas l'intégrité référentielle.

## 5. Tables à couvrir

profiles, préférences, thèmes, sous-thèmes, séries, versions, questions, réponses, catégories, tentatives, réponses de tentative, XP, progression, records, favoris, collections, audit, sync et consentements.

Les tables internes non exposées au client doivent avoir des privilèges et un schéma adaptés.

## 6. Authentification et secrets

Supabase Auth : e-mail/mot de passe, Google OAuth, Apple OAuth, vérification e-mail, récupération mot de passe, renouvellement automatique. Limitation des tentatives et CAPTCHA après échecs selon configuration.

La clé anon/publishable peut être présente côté client avec RLS correctement configurée. La service-role key reste côté serveur/CI sécurisée. Aucun secret dans Git ou logs.

## 7. Tests obligatoires

1. A lit ses thèmes : autorisé.
2. B lit les thèmes de A : aucun résultat.
3. B modifie une ressource de A : refus.
4. B crée un enfant sous un parent de A : refus.
5. A référence une réponse d'une autre question : refus.
6. Requête sans session : refus sur données privées.
7. Injection d'un autre user_id : refus.
8. Edge Function : identité et droits vérifiés côté serveur.

Tests sur instance isolée avec au moins deux utilisateurs.

## 8. Revue

Toute nouvelle table exposée, relation ou Edge Function inclut modèle de menace, policies, tests positifs/négatifs et preuve d'isolation avant fusion.
