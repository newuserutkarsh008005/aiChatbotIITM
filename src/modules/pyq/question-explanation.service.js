import { generateGemini } from '../../ai/providers/gemini.provider.js';
import { searchKnowledge } from '../../rag/retrieval/vector-search.js';
import { parseModelJson } from './question-extraction.service.js';

export async function explainQuestion(question) {
  let sources = [];
  try {
    sources = await searchKnowledge({
      query: question.questionText,
      courseCode: question.document.courseCode,
      topK: 4
    });
  } catch (error) {
    console.warn(`PYQ context retrieval unavailable for question ${question.id}: ${error.message}`);
  }

  const context = sources.map(source =>
    `Source: ${source.title}, page ${source.pageStart}\n${source.content}`
  ).join('\n\n');
  const system = `You are a careful course tutor. Return JSON only: {"explanation":"...","suggestedAnswer":null,"confidence":"LOW|MEDIUM|HIGH","needsReview":false}. Explain the underlying concept, show calculation steps for numerical problems, and explain distractors for choice questions. Never call an AI solution official. Use the supplied official answer as authoritative when available. If no official answer is available, solve only when the question and course context support a reliable solution; put it in suggestedAnswer and set needsReview=true when uncertain. Do not invent missing question text, choices, diagrams, or code. Cite no source that is not in the supplied context.`;
  const userContent = `Question type: ${question.questionType}\nQuestion: ${question.questionText}\nOptions: ${JSON.stringify(question.options)}\nOfficial answer: ${question.answerSource === 'OFFICIAL' ? JSON.stringify(question.officialAnswer) : 'Not available'}\nRetrieved course context:\n${context || 'No matching course material was retrieved.'}`;
  const response = await generateGemini({
    system,
    messages: [{ role: 'user', content: userContent }]
  });
  const result = parseModelJson(response);
  if (typeof result.explanation !== 'string' || !result.explanation.trim()) {
    throw new Error('Question explanation response did not contain explanation text');
  }
  const isOfficial = question.answerSource === 'OFFICIAL' && question.officialAnswer != null;
  const suggestedAnswer = isOfficial || result.needsReview || result.confidence === 'LOW'
    ? null : (result.suggestedAnswer ?? null);
  return {
    explanation: result.explanation.trim(),
    suggestedAnswer,
    answerSource: isOfficial ? 'OFFICIAL' : suggestedAnswer == null ? 'UNVERIFIED' : 'AI_GENERATED',
    needsReview: Boolean(result.needsReview) || (!isOfficial && suggestedAnswer == null),
    sources: sources.map(source => ({
      title: source.title,
      pageStart: source.pageStart,
      pageEnd: source.pageEnd,
      similarity: Number(source.similarity)
    }))
  };
}
