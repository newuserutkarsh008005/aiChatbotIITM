
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { env } from '../../config/env.js';

let client;

function getGemini() {
  if (!env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  client ??= new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  return client;
}


function chooseVisualKind(question) {
  const q = question.toLowerCase();

  const negativeDiagram =
    /\b(?:not|without|no)\s+(?:a\s+)?(?:flowchart|diagram)\b/i.test(q);

  const asksImage =
    /\b(?:image|illustration|picture|visual artwork)\b/i.test(q);

  const asksDiagram =
    /\b(?:diagram|flowchart|flow chart|architecture diagram|sequence diagram|class diagram)\b/i.test(q);

  // Explicit image request takes priority over a negative diagram phrase.
  if (negativeDiagram && asksImage) return 'illustration';

  if (asksDiagram && !negativeDiagram) return 'diagram';

  if (
    /\b(?:architecture|data flow|workflow|algorithm|control flow|state transition|database schema|network topology)\b/i.test(q)
  ) {
    return 'diagram';
  }

  if (
    /\b(?:illustrat|visuali[sz]|draw|show me|how .* works|working of|process of|components of|structure of|life cycle|lifecycle)\b/i.test(q)
  ) {
    return 'illustration';
  }

  return null;
}


function cleanMermaid(code) {
  return code
    .replace(/^```(?:mermaid)?\s*/i, '')
    .replace(/\s*```$/, '')
    .replace(/\r/g, '')
    .split('\n')
    .map(line => {
      // Repair missing whitespace in style declarations.
      return line.replace(
        /^(\s*style\s+\w+)(?=fill:)/,
        '$1 '
      );
    })
    .join('\n')
    .trim();
}

function validateMermaid(code) {
  const startsCorrectly =
    /^(flowchart|graph|sequenceDiagram|classDiagram|stateDiagram|erDiagram|journey|mindmap)\b/m.test(code);

  const hasContent = code.split('\n').length >= 2;

  if (!startsCorrectly || !hasContent) {
    throw new Error('Diagram generator returned invalid Mermaid source');
  }

  return code;
}

async function makeMermaid(question, answer, sources) {
  const context = sources
    .map(s => `${s.title}, pages ${s.pageStart}-${s.pageEnd}: ${s.content}`)
    .join('\n')
    .slice(0, 10000);

  const response = await getGemini().models.generateContent({
    model: env.GEMINI_CHAT_MODEL,
    contents: `Create one accurate Mermaid diagram for this student's question.
Use only concepts supported by the explanation and supplied course context.
Return ONLY Mermaid source. No markdown fences or commentary.
Use flowchart TD unless sequenceDiagram is clearly better.
Use short labels. Put punctuation-heavy labels in quotes.
Do not use HTML tags, HTML line breaks, or markdown inside labels.
Every style declaration must follow this format:
style NodeId fill:#bbf,stroke:#333
Ensure every referenced node exists.

QUESTION:
${question}

EXPLANATION:
${answer.slice(0, 5000)}

COURSE CONTEXT:
${context}`
  });

  const code = validateMermaid(cleanMermaid(response.text || ''));

  return {
    type: 'diagram',
    format: 'mermaid',
    title: 'Concept diagram',
    code
  };
}


async function makeIllustration(question, answer, sources) {
  const accountId = env.CLOUDFLARE_ACCOUNT_ID;
  const token = env.CLOUDFLARE_API_TOKEN;
  const model = env.CLOUDFLARE_IMAGE_MODEL;

  if (!accountId || !token) {
    throw new Error('Cloudflare credentials are not configured');
  }

  const context = sources
    .map(s => `${s.title}, pages ${s.pageStart}-${s.pageEnd}: ${s.content}`)
    .join('\n')
    .slice(0, 4000);

  const prompt = `
Create a colourful educational illustration for an IIT Madras course tutor.

Concept to illustrate: ${question.slice(0, 350)}

Tutor explanation:
${answer.slice(0, 700)}

Course context:
${context.slice(0, 700)}

Requirements:
- Use a clean, light background.
- Use vibrant colours and clear visual hierarchy.
- Show the concept accurately.
- Use short, readable labels.
- Avoid flowcharts and tiny text.
`.trim().slice(0, 2000);

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ prompt })
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success || !data.result?.image) {
    throw new Error(
      `Cloudflare image generation failed: ${JSON.stringify(data.errors || data)}`
    );
  }

  const directory = path.resolve(env.GENERATED_IMAGE_DIR);
  await fs.mkdir(directory, { recursive: true });

  const fileName = `${Date.now()}-${randomUUID()}.png`;

  await fs.writeFile(
    path.join(directory, fileName),
    Buffer.from(data.result.image, 'base64')
  );

  return {
    type: 'image',
    format: 'image/png',
    title: 'Generated learning illustration',
    url: `/api/v1/visuals/${fileName}`,
    alt: `Educational illustration for: ${question.slice(0, 180)}`,
    caption: 'AI-generated educational illustration.'
  };
}


export async function createTutorVisual({ question, answer, sources }) {
  if (env.VISUALIZATION_ENABLED !== 'true') return null;

  const kind = chooseVisualKind(question, answer);
  if (!kind) return null;

  try {
    return kind === 'diagram'
      ? await makeMermaid(question, answer, sources)
      : await makeIllustration(question, answer, sources);
  } catch (error) {
    console.warn('[visualization] skipped:', error.message);
    return null;
  }
}
