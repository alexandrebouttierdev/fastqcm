# Changelog

Les évolutions notables de FastQcm sont consignées ici. Le projet suit Semantic Versioning MAJOR.MINOR.PATCH. Avant la première version publique, les changements sont regroupés sous Unreleased.

## Unreleased

### Ajouté
- Workspace pnpm avec `apps/web`, `packages/domain` et `packages/data`.
- Application React, TypeScript strict, Vite et Tailwind CSS avec un écran technique temporaire.
- PWA installable, démarrage hors ligne et mise à jour à la demande.
- Contrat Result, erreurs typées, journaux structurés et suivi Bugsnag filtré.
- Validation des variables d'environnement et refus des clés Supabase privilégiées.
- Base IndexedDB sans table et fabrique du client Supabase.
- Tests unitaires, d'intégration et de PWA, avec seuils de couverture.
- CI GitHub Actions, Dependabot et licence MIT.
- `packages/json-contract` : lecture et validation des fichiers de séries, détection des doublons, copie et export.
- Moteur de score dans `packages/domain` et tests de mutation.
- Une base locale par espace : sans compte ou par compte.
- Bibliothèque locale : thèmes, sous-thèmes, séries versionnées, import et export.
- Publication automatique sur GitHub Pages.
- Publication sur Vercel, dont l'adresse devient l'adresse officielle.
- Écran d'essai temporaire pour importer, voir et exporter des séries.
- Mode classique : partie enregistrée à chaque action, reprise, abandon et correction finale.
- Modes examen et entraînement, avec choix du mode avant chaque partie.
- Interface ludique en clair et en sombre, avec une mascotte, à la place des écrans d'essai.
- Import guidé : fichier `.json`, ou demande prête à copier pour l'IA de son choix, réponse collée et message de correction.
- Relecture des questions et des bonnes réponses avant l'ajout d'une série.
- Bas de page : copyright, liens vers le site et le LinkedIn de l'auteur et vers le dépôt GitHub.
- En-têtes fixes sur toutes les pages, et boutons d'action toujours visibles pendant une partie.
- Bouton pour passer du mode clair au mode sombre, avec choix gardé sur l'appareil.
- Accueil refait : la mascotte propose la partie à reprendre, et chaque série a sa carte colorée.
- Modification d'une série dans une nouvelle version, corbeille avec restauration.
- Suppression définitive d'une série depuis la corbeille, avec ses parties, après confirmation.
- Référencement : titre et description, adresse canonique, données structurées et image affichée quand on partage le lien.
- Mesure des visites avec Vercel Web Analytics, sur le site Vercel seulement.
- Sons de réponse, de réussite et d'échec, avec un bouton pour les couper.
- Jeu animé : arrivée des questions et des réponses, mascotte, éclats et confettis avec Phaser.
- Bouton « Rejouer » à la fin d'une partie, sur la même version et dans le même mode.

### Corrigé
- Un double-clic ne rend plus une copie d'examen et ne saute plus de question.
- L'examen n'oublie plus de réponse quand on coche vite.
- Le bouton Retour du navigateur ou du téléphone ferme l'écran affiché au lieu de quitter l'application.
- La durée d'une partie ne compte plus le temps où l'application est masquée, et la progression compte la question validée.
- Éditeur : changer de type ne perd plus les réponses, retirer une question demande confirmation et Entrée n'enregistre plus la série.
- Le guide « Créer avec une IA » garde la saisie quand on le quitte.
- Téléphone couché : la question et ses réponses tiennent ensemble à l'écran en mode classique.

### Documentation
- Cahier des charges général.
- Architecture cible et proposition de monorepo.
- Modèle conceptuel PostgreSQL.
- Exigences Supabase RLS.
- Contrat JSON et règles IA externes.
- Stockage offline et synchronisation.
- Moteur métier et modes de jeu.
- Stratégie de tests.
- Politique de sécurité.
- CI/CD et déploiement.
- Guide de contribution et instructions agents.
- ADR initiaux.
- ADR-0007 à ADR-0009 et guide de démarrage.
- ADR-0010 : arbitrages du modèle SQL, du contrat JSON et des états de tentative.
- ADR-0011 : validation du contrat JSON.
- ADR-0012 : moteur de score.
- ADR-0013 : mode sans compte.
- ADR-0014 : bibliothèque locale.
- ADR-0015 : publication sur GitHub Pages.
- ADR-0016 : mode classique et parties locales.
- ADR-0017 : modes examen et entraînement, interface ludique.
- ADR-0018 : import guidé et demande à une IA externe.
- ADR-0019 : effets de jeu avec Phaser et choix du thème.
- ADR-0020 : gestion de la bibliothèque et sons.
- `regles_prompt.md` réécrit : modèle complet, identifiants, valeurs par défaut et vérifications.
