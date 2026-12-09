import { GoogleGenAI } from '@google/genai';
import { env } from '../../config/env.js';

let client;
function getClient() {
  if (!env.GEMINI_API_KEY) throw Object.assign(new Error('GEMINI_API_KEY is not configured'), { status: 503 });
  client ??= new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  return client;
}

export async function embedText(text) {
  const response = await getClient().models.embedContent({
    model: env.GEMINI_EMBEDDING_MODEL,
    contents: text,
    config: { outputDimensionality: env.EMBEDDING_DIMENSIONS }
  });
  const vector = response.embeddings?.[0]?.values;
  if (!vector?.length) throw new Error('Gemini returned no embedding vector');
  if (vector.length !== env.EMBEDDING_DIMENSIONS) {
    throw new Error(`Embedding dimension mismatch: expected ${env.EMBEDDING_DIMENSIONS}, received ${vector.length}`);
  }
  return vector;
}

export async function generateGemini({ system, messages, temperature = 0.35, maxOutputTokens = 2200 }) {
  const response = await getClient().models.generateContent({
    model: env.GEMINI_CHAT_MODEL,
    contents: messages.map(m => `${m.role === 'assistant' ? 'Assistant' : 'Student'}: ${m.content}`).join('\n\n'),
    config: {
      systemInstruction: system,
      temperature,
      maxOutputTokens
    }
  });
  return response.text || '';
}
