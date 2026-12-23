import type { DraftQuestion, ImportMatch } from '@fastqcm/application';
import type { AttemptMode, Difficulty } from '@fastqcm/domain';
import type {
  ContractIssue,
  ContractIssueCode,
  ContractPath,
  ContractWarningCode,
} from '@fastqcm/json-contract';

export const difficultyLabels: Readonly<Record<Difficulty, string>> = {
  easy: 'Facile',
  medium: 'Moyen',
  hard: 'Difficile',
};

export const questionTypeLabels: Readonly<Record<DraftQuestion['type'], string>> = {
  single_choice: 'Réponse unique',
  multiple_choice: 'Réponses multiples',
  true_false: 'Vrai/Faux',
};

export const unfinishedLabels: Readonly<Record<AttemptMode, string>> = {
  classic: 'Partie classique en cours',
  exam: 'Examen en cours',
  training: 'Entraînement en cours',
};

export const matchLabels: Readonly<Record<ImportMatch['kind'], string | undefined>> = {
  none: undefined,
  exact_duplicate: 'Cette série est déjà dans votre bibliothèque.',
  identity_conflict: 'Une autre version de cette série est déjà dans votre bibliothèque.',
  potential_duplicate: 'Une série au contenu identique est déjà dans votre bibliothèque.',
};

const CORRECTED_ISSUES = 50;

export const warningLabels: Readonly<Record<ContractWarningCode, string>> = {
  ineffective_penalty: 'pénalité sans effet pour ce type de question',
  unused_category: 'catégorie inutilisée',
};

export const issueLabels: Readonly<Record<ContractIssueCode, string>> = {
  missing_property: 'information manquante',
  unknown_property: 'information non prévue par le format',
  invalid_type: 'type de valeur incorrect',
  invalid_format: 'format incorrect',
  invalid_value: 'valeur non autorisée',
  too_small: 'valeur trop petite ou trop courte',
  too_large: 'valeur trop grande ou trop longue',
  too_many_decimals: 'plus de deux décimales',
  invalid_correct_answers: 'nombre de bonnes réponses incorrect',
  invalid_true_false_answers: 'les réponses doivent être « Vrai » puis « Faux »',
  not_utc: 'date non exprimée en UTC',
  duplicate_id: 'identifiant déjà utilisé',
  duplicate_category_name: 'nom de catégorie déjà utilisé',
  duplicate_category_reference: 'catégorie indiquée deux fois',
  unknown_category: 'catégorie inexistante',
  blank_text: 'texte vide',
  unsupported_character: 'caractère non pris en charge',
};

const errorLabels: Readonly<Record<string, string>> = {
  'series_file/invalid_extension': 'Choisissez un fichier .json.',
  'series_file/too_large': 'Le fichier dépasse 10 Mo.',
  'series_file/invalid_encoding': 'Le fichier n’est pas encodé en UTF-8.',
  'series_file/invalid_json': 'Le fichier n’est pas un JSON valide.',
  'series_file/missing_version': 'Ce fichier n’est pas une série FastQcm.',
  'series_file/unsupported_version': 'Cette version du format n’est pas prise en charge.',
  'series_file/invalid_content': 'La série contient des erreurs. Rien n’a été importé.',
  'library/invalid_name': 'Le thème et le sous-thème doivent contenir de 1 à 100 caractères.',
  'library/archived_destination': 'Ce thème ou ce sous-thème est archivé.',
  'library/not_archived': 'Cette série n’est plus dans la corbeille. Rien n’a été supprimé.',
  'library/outdated_import_preview':
    'La bibliothèque a changé depuis l’aperçu. Recommencez l’import.',
  'library/outdated_draft':
    'Cette série a été modifiée ailleurs depuis l’ouverture. Rien n’a été enregistré.',
  'library/not_found': 'Cette série n’existe plus.',
  'library_store/quota_exceeded': 'Le stockage du navigateur est plein. Rien n’a été enregistré.',
};

export function describeError(code: string): string {
  return errorLabels[code] ?? 'Une erreur est survenue. Rien n’a été enregistré.';
}

export function describeEditError(code: string): string {
  return code === 'series_file/invalid_content'
    ? 'La série contient des erreurs. Rien n’a été enregistré.'
    : describeError(code);
}

/** Une réponse collée n'est pas un fichier : ses erreurs de lecture appellent d'autres gestes. */
const replyErrorLabels: Readonly<Record<string, string>> = {
  'series_file/too_large': 'La réponse dépasse 10 Mo.',
  'series_file/invalid_json':
    'Le JSON est absent, incomplet ou mal écrit. Copiez tout le bloc de code. S’il est coupé, demandez moins de questions.',
  'series_file/missing_version': 'Cette réponse ne suit pas le format FastQcm.',
};

export function describeReplyError(code: string): string {
  return replyErrorLabels[code] ?? describeError(code);
}

/** Message à renvoyer à l'IA pour qu'elle corrige elle-même son QCM. */
export function describeCorrection(issues: readonly ContractIssue[]): string {
  const lines = issues
    .slice(0, CORRECTED_ISSUES)
    .map(({ code, path }) => `- ${path.join('.') || 'document'} : ${issueLabels[code]}`);
  const hidden = issues.length - lines.length;
  return [
    'FastQcm refuse ce QCM. Corrige les erreurs ci-dessous sans changer le reste, puis redonne le JSON complet dans un fichier `qcm.json` à télécharger, ou dans un seul bloc de code si tu ne peux pas créer de fichier. Dans les chemins, les listes commencent à 0.',
    '',
    ...lines,
    ...(hidden > 0 ? [`- et ${String(hidden)} autres erreurs du même genre`] : []),
  ].join('\n');
}

const listLabels: Readonly<Record<string, string>> = {
  questions: 'question',
  answers: 'réponse',
  categories: 'catégorie',
};

const propertyLabels: Readonly<Record<string, string>> = {
  title: 'titre',
  text: 'texte',
  answers: 'réponses',
  explanation: 'explication',
  settings: 'réglages',
  pass_threshold: 'seuil de réussite',
};

/** Transforme `series.questions.2.answers.0.text` en « question 3 › réponse 1 › texte ». */
export function describePath(path: ContractPath): string {
  return path
    .flatMap((segment, index) => {
      const next = path[index + 1];
      if (typeof segment === 'number') {
        const list = path[index - 1];
        return `${listLabels[String(list)] ?? String(list)} ${String(segment + 1)}`;
      }
      return segment === 'series' || typeof next === 'number'
        ? []
        : (propertyLabels[segment] ?? segment);
    })
    .join(' › ');
}

/** Nom de fichier lisible sur tous les systèmes. */
export function toFileName(title: string): string {
  const name = title
    .normalize('NFC')
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}]+/gu, '-')
    .replaceAll(/^-+|-+$/g, '');
  return `${name === '' ? 'serie' : name}.json`;
}
