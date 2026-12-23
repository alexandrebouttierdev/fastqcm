import type { SeriesV1 } from '@fastqcm/json-contract';
import type { LibraryDependencies } from './library-store.ts';

export interface SeriesRequest {
  /** Sujet, niveau et consignes, en texte libre. */
  readonly subject: string;
  /** Proposé par l'IA s'il est vide. */
  readonly title: string;
  readonly difficulty: SeriesV1['difficulty'];
  readonly questionCount: number;
  readonly timer: SeriesV1['settings']['timer'];
}

const difficulties: Readonly<Record<SeriesRequest['difficulty'], string>> = {
  easy: 'facile',
  medium: 'moyenne',
  hard: 'difficile',
};

/**
 * Message à envoyer à l'IA choisie par l'utilisateur, suivi des règles officielles. L'identifiant et
 * la date sont fournis : une IA recopierait sinon ceux du modèle, et deux QCM seraient confondus.
 */
export function buildSeriesRequest(
  { generateId, now }: Pick<LibraryDependencies, 'generateId' | 'now'>,
  { subject, title, difficulty, questionCount, timer }: SeriesRequest,
  rules: string,
): string {
  const seriesId = generateId().toLowerCase();
  return `Génère un QCM pour l'application FastQcm à partir de cette demande. Suis exactement les règles placées après elle.

# Demande

- Sujet et consignes : ${subject.trim()}
- Titre : ${title.trim() === '' ? 'à proposer d’après le sujet' : title.trim()}
- Nombre de questions : ${String(questionCount)}
- Difficulté : ${difficulties[difficulty]}, soit \`"difficulty": "${difficulty}"\`
- Chronomètre : \`"timer": ${JSON.stringify(timer)}\`
- À recopier tel quel : \`"series_id": "${seriesId}"\` et \`"exported_at": "${now().toISOString()}"\`
- Début de tous les autres identifiants : \`${seriesId.slice(0, 8)}\`

${rules.trim()}
`;
}
