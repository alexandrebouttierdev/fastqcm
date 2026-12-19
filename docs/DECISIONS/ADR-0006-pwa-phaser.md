# ADR-0006 — PWA et périmètre de Phaser.js

- Statut : accepté
- Date : 2026-12-19

## Contexte
FastQcm doit être installable mobile/desktop sans applications natives, avec gameplay animé.

## Décision
PWA React/Vite avec Workbox. Phaser.js pour animations et interactions visuelles du gameplay uniquement. React conserve navigation, dashboard, Builder et formulaires. Pas d'application native ni wrapper desktop.

## Conséquences
Tester PWA, Service Worker et IndexedDB sur navigateurs cibles. Le moteur métier ne dépend pas de Phaser. Les mises à jour sont différées pendant partie ou édition.