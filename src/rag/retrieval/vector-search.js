import { prisma } from '../../config/database.js';
import { env } from '../../config/env.js';
import { embedText } from '../../ai/providers/gemini.provider.js';

export async function searchKnowledge({ query, courseCode, weekNumber, topK = env.TOP_K }) {
  const vector = await embedText(query);
  const vectorLiteral = `[${vector.join(',')}]`;
  const rows = await prisma.$queryRaw`
    SELECT c.id, c.content, c."pageStart", c."pageEnd", c."chunkIndex",
           d."courseCode", d."weekNumber", d.title,
           1 - (c.embedding <=> ${vectorLiteral}::vector) AS similarity
    FROM "DocumentChunk" c
    JOIN "StudyDocument" d ON d.id = c."documentId"
    WHERE c.embedding IS NOT NULL
      AND (${courseCode ?? null}::text IS NULL OR d."courseCode" = ${courseCode ?? null})
      AND (${weekNumber ?? null}::int IS NULL OR d."weekNumber" = ${weekNumber ?? null})
    ORDER BY c.embedding <=> ${vectorLiteral}::vector
    LIMIT ${Math.min(Math.max(Number(topK) || env.TOP_K, 1), 20)}
  `;
  return rows;
}
