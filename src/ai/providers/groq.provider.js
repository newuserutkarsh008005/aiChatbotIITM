import Groq from 'groq-sdk';
import { env } from '../../config/env.js';

let client;
function getClient() {
  if (!env.GROQ_API_KEY) throw Object.assign(new Error('GROQ_API_KEY is not configured'), { status: 503 });
  client ??= new Groq({ apiKey: env.GROQ_API_KEY });
  return client;
}
export async function generateGroq({ system, messages, temperature = 0.35, maxOutputTokens = 2200 }) {
  const response = await getClient().chat.completions.create({
    model: env.GROQ_CHAT_MODEL,
    messages: [
      { role: 'system', content: system },
      ...messages.map(m => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content
      }))
    ],
    temperature,
    max_tokens: maxOutputTokens
  });
  return response.choices?.[0]?.message?.content || '';
}
