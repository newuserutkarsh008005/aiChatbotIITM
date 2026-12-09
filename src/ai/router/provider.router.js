import { env } from '../../config/env.js';
import { generateGemini } from '../providers/gemini.provider.js';
import { generateGroq } from '../providers/groq.provider.js';

const retryable = err => [429, 500, 502, 503, 504].includes(err.status) || err.code === 'ETIMEDOUT';

export async function generateAnswer(input, options = {}) {
  const defaultGenerators = { gemini: generateGemini, groq: generateGroq };
  const generators = options.generators || defaultGenerators;
  const primary = options.primary || env.AI_DEFAULT_PROVIDER;
  const fallback = options.fallback || env.AI_FALLBACK_PROVIDER;
  try {
    return { text: await generators[primary](input), provider: primary };
  } catch (error) {
    if (fallback === primary || !generators[fallback] || !retryable(error)) throw error;
    return { text: await generators[fallback](input), provider: fallback };
  }
}

export function isRetryableProviderError(error) {
  return retryable(error);
}
