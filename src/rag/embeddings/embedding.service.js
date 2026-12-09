import { embedText } from '../../ai/providers/gemini.provider.js';
export async function embedMany(texts) {
  const vectors = [];
  for (const text of texts) vectors.push(await embedText(text));
  return vectors;
}
