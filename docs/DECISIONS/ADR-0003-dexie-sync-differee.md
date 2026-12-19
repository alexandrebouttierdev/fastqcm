# ADR-0003 — Stockage local Dexie et synchronisation différée

- Statut : accepté
- Date : 2026-12-19

## Contexte

L'application doit fonctionner offline et retrouver les données du compte sur plusieurs appareils sans synchronisation temps réel.

## Décision

IndexedDB via Dexie.js derrière une abstraction et des repositories locaux. Supabase est le cloud central. Mutations offline en queue persistante puis envoyées au retour réseau ou à la demande. Pas de Supabase Realtime ni de polling périodique. Moteur sync indépendant de React, idempotence, retry backoff et détection de conflits.

## Conséquences

Les changements sont locaux immédiatement. Les autres appareils récupèrent à l'ouverture ou à l'actualisation. Les conflits préservent les deux versions et demandent le choix utilisateur.
