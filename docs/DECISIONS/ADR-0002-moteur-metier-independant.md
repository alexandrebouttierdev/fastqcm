# ADR-0002 — Moteur métier indépendant de React

- Statut : accepté
- Date : 2026-12-19

## Contexte

Les règles QCM et les cinq modes sont critiques et doivent être testables sans interface.

## Décision

Moteur TypeScript pur, indépendant de React, DOM, Phaser et Supabase. Hooks React comme adaptateurs. Phaser réservé aux animations et interactions visuelles.

## Conséquences

Tests unitaires et Property-Based sans navigateur, règles réutilisables et aucun calcul de score ou transition de partie dans les composants.
