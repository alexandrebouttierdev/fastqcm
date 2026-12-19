# ADR-0004 — JSON comme format unique d'échange

- Statut : accepté
- Date : 2026-12-19

## Contexte

Les QCM doivent être générés avec des IA externes, importés et transmis librement sous forme de fichiers.

## Décision

JSON est le seul format d'import/export. Contrat versionné, validation stricte, migrations. Import avec prévisualisation, rapport et confirmation. Pas de correction automatique. Doublons soumis au choix utilisateur.

## Conséquences

Le schéma doit être stable et documenté ; migrations testées ; générateur de prompts fondé sur regles_prompt.md et le schéma officiel. CSV/XLSX hors périmètre.
