# ADR-0005 — Supabase et isolation RLS

- Statut : accepté
- Date : 2026-12-19

## Contexte
FastQcm nécessite comptes, stockage cloud et séparation stricte des bibliothèques.

## Décision
Utiliser Supabase PostgreSQL et Supabase Auth. Toutes les données utilisateur exposées sont protégées par RLS. Authentification e-mail/mot de passe, Google et Apple. Service-role key uniquement côté serveur.

## Conséquences
Chaque nouvelle table doit avoir policies et tests RLS. Relations parent/enfant vérifient la propriété. Tests multi-comptes obligatoires. Aucun partage entre bibliothèques.