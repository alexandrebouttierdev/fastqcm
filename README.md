<div align="center">

<img src="docs/images/banniere.webp" alt="FastQcm : des QCM qui donnent envie de jouer. Modes classique, examen et entraînement, utilisable hors ligne." width="100%">

<br><br>

**Créez vos QCM avec l'IA de votre choix, puis jouez-les sur téléphone ou ordinateur, même hors ligne.**

Gratuit · open source · sans compte · sans publicité

[![CI](https://github.com/alexandrebouttierdev/fastqcm/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/alexandrebouttierdev/fastqcm/actions/workflows/ci.yml)
[![Licence MIT](https://img.shields.io/badge/licence-MIT-2F5BFF)](LICENSE)
![PWA hors ligne](https://img.shields.io/badge/PWA-hors%20ligne-149C6E?logo=pwa&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Phaser 4](https://img.shields.io/badge/Phaser-4-D43F66)

**[Jouer maintenant](https://fastqcm.vercel.app/)** ·
[Aperçu](#aperçu) · [Créer un QCM](#créer-un-qcm-avec-une-ia) ·
[Fonctionnalités](#fonctionnalités) · [Vos données](#vos-données) ·
[Développer](#développer) · [Documentation](#documentation)

</div>

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/accueil-sombre.webp">
  <img src="docs/images/accueil-clair.webp" alt="Accueil de FastQcm : la mascotte propose de reprendre une partie, au-dessus des séries rangées par thème">
</picture>

FastQcm transforme vos révisions en jeu. Décrivez un sujet, l'IA que vous utilisez déjà écrit
les questions, et FastQcm les vérifie avant de les ajouter à votre bibliothèque. Il ne reste
qu'à jouer, avec Bulle, la mascotte.

## Aperçu

<table>
<tr>
<td width="25%" align="center"><img src="docs/images/classique.webp" alt="Mode classique : une question et quatre tuiles de couleur"></td>
<td width="25%" align="center"><img src="docs/images/examen.webp" alt="Mode examen : réponse cochée, bouton À revoir et accès à la copie"></td>
<td width="25%" align="center"><img src="docs/images/entrainement.webp" alt="Mode entraînement : bonne réponse, explication et confettis"></td>
<td width="25%" align="center"><img src="docs/images/resultat.webp" alt="Résultat : seuil atteint, 80 % de réussite et copie corrigée"></td>
</tr>
<tr>
<td align="center"><strong>Classique</strong><br>Une question à la fois, correction à la fin.</td>
<td align="center"><strong>Examen</strong><br>Circulez, modifiez, puis rendez votre copie.</td>
<td align="center"><strong>Entraînement</strong><br>Chaque réponse est corrigée aussitôt.</td>
<td align="center"><strong>Résultat</strong><br>Score, durée et correction détaillée.</td>
</tr>
</table>

<sub>Captures de l'application réelle, avec des données d'exemple.</sub>

## Créer un QCM avec une IA

FastQcm n'appelle aucune IA : vous gardez la vôtre, et rien ne part sans vous.

1. **Décrivez** le sujet, le niveau, le nombre de questions et la difficulté.
2. **Copiez la demande** préparée par FastQcm et envoyez-la à l'IA de votre choix.
3. **Rapportez** le fichier `.json` qu'elle produit, ou collez sa réponse.

FastQcm contrôle tout le contenu. En cas d'erreur, il prépare le message à renvoyer à l'IA.
Les règles qu'il lui transmet sont publiques : [regles_prompt.md](docs/regles_prompt.md).

Déjà un fichier ? Importez-le directement, par exemple
[complete.json](packages/json-contract/fixtures/v1/valid/complete.json).

## Fonctionnalités

| Domaine | Disponible aujourd'hui |
| --- | --- |
| **Jeu** | Trois modes, partie enregistrée à chaque action, reprise, animations et sons, que l'on peut couper |
| **Questions** | Réponse unique, réponses multiples, Vrai/Faux ; jusqu'à 250 questions par série |
| **Bibliothèque** | Rangement par thème et sous-thème, modification dans une nouvelle version, corbeille avec restauration ou suppression définitive |
| **Échange** | Import et export `.json`, détection des doublons, erreurs localisées question par question |
| **Confort** | Thème clair ou sombre, usage au clavier, animations réduites si l'appareil le demande |
| **Installation** | Depuis le navigateur, sur téléphone ou ordinateur, sans magasin d'applications |

**À venir :** modes chronométré et survie, historique, progression, éditeur complet. Les comptes
et la synchronisation entre appareils sont prévus pour la version 2.

## Vos données

- Vos séries et vos parties restent **dans votre navigateur**. Il n'y a ni compte ni serveur.
- Les statistiques de visite sont **désactivées par défaut**. Si vous les autorisez en bas de
  l'accueil, Vercel compte vos visites sans cookie, jamais vos QCM ni vos réponses.
- Effacer les données du navigateur les supprime : exportez les séries auxquelles vous tenez.

## Développer

Prérequis : Node.js 24.15 ou supérieur.

```bash
corepack enable
pnpm install
pnpm dev
```

`pnpm check` exécute les contrôles qualité. Voir le
[guide de démarrage](docs/DEVELOPMENT_SETUP.md) et le [guide de contribution](docs/CONTRIBUTING.md).

### Architecture

```mermaid
flowchart LR
    UI["apps/web<br/>React, Tailwind, Phaser"] --> APP["application<br/>cas d'usage"]
    APP --> DOM["domain<br/>score et parties"]
    APP --> JSON["json-contract<br/>format des QCM"]
    DATA["data<br/>Dexie, IndexedDB"] -- "met en œuvre le stockage" --> APP
```

- **Le moteur de jeu ne dépend pas de l'interface** : il se teste sans navigateur.
- **Une version jouée ne change jamais** : modifier une série en crée une nouvelle.
- **Phaser ne dessine que les effets** : les questions restent de vraies pages, lisibles par un
  lecteur d'écran.

Tests unitaires, par propriétés, de mutation et dans un vrai navigateur s'exécutent à chaque
publication.

## Documentation

| Sujet | Document |
| --- | --- |
| Produit | [Cahier des charges](docs/CAHIER_DES_CHARGES.md) · [Moteur et modes de jeu](docs/GAME_ENGINE.md) |
| Technique | [Architecture](docs/ARCHITECTURE.md) · [Décisions](docs/DECISIONS/README.md) · [Tests](docs/TESTING.md) · [Déploiement](docs/DEPLOYMENT.md) |
| Données | [Format JSON](docs/JSON_SCHEMA.md) · [Modèle cloud](docs/DATABASE.md) · [Synchronisation](docs/SYNC.md) |
| Sécurité | [Politique de sécurité](docs/SECURITY.md) · [Règles d'accès RLS](docs/RLS.md) |
| Projet | [Sommaire complet](docs/README.md) · [Historique](CHANGELOG.md) · [Instructions pour les agents](AGENTS.md) |

## Licence

[MIT](LICENSE) © 2026 [Alexandre Bouttier](https://www.alexandrebouttier.fr) ·
[LinkedIn](https://www.linkedin.com/in/alexandrebouttier)

Les polices Gabarito et Atkinson Hyperlegible sont distribuées sous licence OFL-1.1.
