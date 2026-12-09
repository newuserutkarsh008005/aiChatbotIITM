-- Additive completion of the existing PYQ schema. Existing rows and migration history remain intact.
ALTER TABLE "Question"
  ADD COLUMN "sourceQuestionNumber" TEXT,
  ADD COLUMN "sourceKey" TEXT,
  ADD COLUMN "needsReview" BOOLEAN NOT NULL DEFAULT false;

DROP INDEX IF EXISTS "Question_documentId_questionNumber_key";
CREATE UNIQUE INDEX "Question_documentId_sourceKey_key"
  ON "Question"("documentId", "sourceKey");
CREATE INDEX "Question_documentId_topic_idx"
  ON "Question"("documentId", "topic");
CREATE INDEX "Question_documentId_questionType_idx"
  ON "Question"("documentId", "questionType");
CREATE INDEX "QuestionAttempt_sessionId_questionId_createdAt_idx"
  ON "QuestionAttempt"("sessionId", "questionId", "createdAt");

ALTER TABLE "MockTestQuestion" ADD COLUMN "marksPossible" DOUBLE PRECISION;

ALTER TABLE "MockTestQuestion"
  ADD CONSTRAINT "MockTestQuestion_questionId_fkey"
  FOREIGN KEY ("questionId") REFERENCES "Question"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- The prior partial PYQ migration removes visuals despite migration 0002 adding it.
ALTER TABLE "Message" ADD COLUMN IF NOT EXISTS "visuals" JSONB;
