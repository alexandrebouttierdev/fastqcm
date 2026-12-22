import type { SeriesContent } from '@fastqcm/domain';
import type { SeriesV1 } from '@fastqcm/json-contract';

/** Convertit un contenu importé. Les clés techniques sont nouvelles à chaque version (ADR-0010). */
export function toSeriesContent(series: SeriesV1, generateId: () => string): SeriesContent {
  const categories = series.categories.map((category) => ({
    id: generateId(),
    exchangeId: category.id.toLowerCase(),
    name: category.name,
  }));
  const categoryIds = new Map(categories.map(({ exchangeId, id }) => [exchangeId, id]));

  return {
    title: series.title,
    ...(series.description !== undefined && { description: series.description }),
    difficulty: series.difficulty,
    questionOrder: series.settings.question_order,
    answerOrder: series.settings.answer_order,
    timer: series.settings.timer,
    showExplanations: series.settings.show_explanations,
    passThreshold: series.settings.pass_threshold,
    categorySelectionMode: series.settings.category_selection_mode,
    categories,
    questions: series.questions.map((question) => ({
      id: generateId(),
      exchangeId: question.id.toLowerCase(),
      type: question.type,
      text: question.text,
      ...(question.explanation !== undefined && { explanation: question.explanation }),
      answers: question.answers.map((answer) => ({
        id: generateId(),
        exchangeId: answer.id.toLowerCase(),
        text: answer.text,
        isCorrect: answer.is_correct,
      })),
      // Le contrat garantit que chaque référence désigne une catégorie de la série.
      categoryIds: question.category_ids.flatMap((id) => categoryIds.get(id.toLowerCase()) ?? []),
      isDifficult: question.is_difficult,
      points: question.scoring.points,
      penaltyPerWrongSelection: question.scoring.penalty_per_wrong_selection,
    })),
  };
}

/** Opération inverse : seules les identités d'échange sont exportées. */
export function toSeriesV1(content: SeriesContent): SeriesV1 {
  const exchangeIds = new Map(content.categories.map(({ id, exchangeId }) => [id, exchangeId]));

  return {
    title: content.title,
    ...(content.description !== undefined && { description: content.description }),
    difficulty: content.difficulty,
    settings: {
      question_order: content.questionOrder,
      answer_order: content.answerOrder,
      timer: content.timer,
      show_explanations: content.showExplanations,
      pass_threshold: content.passThreshold,
      category_selection_mode: content.categorySelectionMode,
    },
    categories: content.categories.map(({ exchangeId, name }) => ({ id: exchangeId, name })),
    questions: content.questions.map((question) => ({
      id: question.exchangeId,
      type: question.type,
      text: question.text,
      answers: question.answers.map((answer) => ({
        id: answer.exchangeId,
        text: answer.text,
        is_correct: answer.isCorrect,
      })),
      ...(question.explanation !== undefined && { explanation: question.explanation }),
      category_ids: question.categoryIds.flatMap((id) => exchangeIds.get(id) ?? []),
      is_difficult: question.isDifficult,
      scoring: {
        points: question.points,
        penalty_per_wrong_selection: question.penaltyPerWrongSelection,
      },
    })),
  };
}
