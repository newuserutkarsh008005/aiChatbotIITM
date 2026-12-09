import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/database.js';
import { generateAnswer } from '../../ai/router/provider.router.js';
import { searchKnowledge } from '../../rag/retrieval/vector-search.js';
import { createTutorVisual } from '../../ai/visualization/visualization.service.js';
import { ok, fail } from '../../utils/http.js';
import { buildRetrievedContext, buildTutorSystemPrompt, trimConversationHistory } from './tutor.prompt.js';

const router = Router();

const chatSchema = z.object({
  sessionId: z.string().min(1).max(100),
  message: z.string().min(1).max(8000),
  courseCode: z.string().optional(),
  weekNumber: z.number().int().positive().optional(),
  mode: z.enum(['LEARN', 'QUICK_REVISION', 'PYQ', 'DOUBT']).default('LEARN')
});

// Determine the visual format requested by the student.
function getVisualInstructions(message) {
  const q = message.toLowerCase();

  const asksIllustration =
    /\b(image|illustration|picture|visual artwork|colourful artwork|colorful artwork)\b/i.test(q);

  const asksDiagram =
    /\b(diagram|flowchart|flow chart|sequence diagram|class diagram|architecture diagram)\b/i.test(q);

  const rejectsDiagram =
    /\b(?:not|without|no)\s+(?:a\s+)?(?:flowchart|flow chart|diagram)\b/i.test(q);

  // Explicit image requests take priority over diagram requests.
  if (asksIllustration) {
    return `
VISUAL MODE: IMAGE ILLUSTRATION

- Explain the concept using clear educational prose.
- Do NOT include Mermaid code, flowchart syntax, or diagram source in the answer.
- A separate AI-generated educational illustration will be provided.
- Do not claim that an image is already displayed in the text.
`;
  }

  if (asksDiagram && !rejectsDiagram) {
    return `
VISUAL MODE: TECHNICAL DIAGRAM

- Include a Mermaid diagram when it genuinely helps explain the concept.
- Keep the diagram technically accurate and easy to understand.
- Do not generate an unrelated image illustration.
`;
  }

  if (rejectsDiagram) {
    return `
VISUAL MODE: NO DIAGRAM

- Explain the concept using normal educational prose.
- Do NOT include Mermaid code or flowchart syntax.
`;
  }

  return `
VISUAL MODE: AUTOMATIC

- Use Mermaid only when a technical diagram genuinely improves understanding.
- Do not force diagrams into ordinary explanations.
`;
}

router.post('/chat', async (req, res, next) => {
  const parsed = chatSchema.safeParse(req.body);

  if (!parsed.success) {
    return fail(
      res,
      400,
      'VALIDATION_ERROR',
      'Invalid tutor request',
      parsed.error.issues
    );
  }

  try {
    const input = parsed.data;

    // 1. Retrieve relevant course material and bounded history for this session.
    const [sources, recentMessages] = await Promise.all([
      searchKnowledge({
        query: input.message,
        courseCode: input.courseCode,
        weekNumber: input.weekNumber
      }),
      prisma.message.findMany({
        where: {
          conversation: {
            sessionId: input.sessionId
          }
        },
        orderBy: { createdAt: 'desc' },
        take: 12,
        select: {
          role: true,
          content: true,
          createdAt: true
        }
      })
    ]);

    // 2. Build source-grounded context and remove weak or irrelevant retrieval matches.
    const grounded = buildRetrievedContext(sources);

    // 3. Configure visual behaviour.
    const visualInstructions = getVisualInstructions(input.message);

    // 4. Build the approved teaching prompt and ordered, session-only history.
    const system = `${buildTutorSystemPrompt({
      mode: input.mode,
      courseCode: input.courseCode,
      weekNumber: input.weekNumber,
      context: grounded.context
    })}\n\n${visualInstructions}`;

    const historyMessages = trimConversationHistory(recentMessages, {
      maxTurns: 6,
      maxCharacters: 12000
    });

    // 5. Generate the text answer with the current question separate from history.
    const generated = await generateAnswer({
      system,
      messages: [
        ...historyMessages,
        {
          role: 'user',
          content: input.message
        }
      ],
      temperature: 0.35,
      maxOutputTokens: 2200
    });

    // 6. Generate the requested visual separately.
    // Visual failures must not prevent delivery of the text answer.
    const visual = await createTutorVisual({
      question: input.message,
      answer: generated.text,
      sources: grounded.sources
    });

    const visuals = visual ? [visual] : [];

    // 7. Persist the anonymous conversation.
    const session = await prisma.conversation.upsert({
      where: {
        sessionId: input.sessionId
      },
      create: {
        sessionId: input.sessionId,
        courseCode: input.courseCode ?? null
      },
      update: {
        updatedAt: new Date(),
        courseCode: input.courseCode ?? undefined
      }
    });

    await prisma.message.createMany({
      data: [
        {
          conversationId: session.id,
          role: 'USER',
          content: input.message
        },
        {
          conversationId: session.id,
          role: 'ASSISTANT',
          content: generated.text,
          provider: generated.provider
        }
      ]
    });

    // 8. Return tutor response, visual, and source references.
    return ok(
      res,
      {
        sessionId: input.sessionId,
        answer: generated.text,
        provider: generated.provider,
        visuals,
        sources: grounded.sources.map(s => ({
          documentTitle: s.title,
          courseCode: s.courseCode,
          weekNumber: s.weekNumber,
          pageStart: s.pageStart,
          pageEnd: s.pageEnd,
          similarity: Number(s.similarity)
        }))
      },
      'Tutor response generated'
    );

  } catch (e) {
    next(e);
  }
});

// Retrieve anonymous conversation history.
router.get('/sessions/:sessionId', async (req, res, next) => {
  try {
    const session = await prisma.conversation.findUnique({
      where: {
        sessionId: req.params.sessionId
      },
      include: {
        messages: {
          orderBy: {
            createdAt: 'asc'
          }
        }
      }
    });

    if (!session) {
      return fail(
        res,
        404,
        'SESSION_NOT_FOUND',
        'Conversation not found'
      );
    }

    return ok(res, session);

  } catch (e) {
    next(e);
  }
});

export default router;
