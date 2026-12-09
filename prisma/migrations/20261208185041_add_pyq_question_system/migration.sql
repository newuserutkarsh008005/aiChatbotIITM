/*
  Warnings:

  - You are about to drop the column `visuals` on the `Message` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('NOTES', 'PYQ', 'QUIZ', 'END_TERM');

-- CreateEnum
CREATE TYPE "AnswerSource" AS ENUM ('OFFICIAL', 'AI_GENERATED', 'UNVERIFIED');

-- CreateEnum
CREATE TYPE "MockTestStatus" AS ENUM ('IN_PROGRESS', 'SUBMITTED', 'EXPIRED');

-- AlterTable
ALTER TABLE "Message" DROP COLUMN "visuals";

-- AlterTable
ALTER TABLE "StudyDocument" ADD COLUMN     "documentType" "DocumentType" NOT NULL DEFAULT 'NOTES',
ADD COLUMN     "durationMinutes" INTEGER,
ADD COLUMN     "examDate" TIMESTAMP(3),
ADD COLUMN     "examType" TEXT,
ADD COLUMN     "totalMarks" DOUBLE PRECISION,
ALTER COLUMN "weekNumber" DROP NOT NULL;

-- CreateTable
CREATE TABLE "Question" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "questionNumber" INTEGER NOT NULL,
    "questionText" TEXT NOT NULL,
    "questionType" TEXT NOT NULL DEFAULT 'MCQ',
    "marks" DOUBLE PRECISION,
    "options" JSONB,
    "officialAnswer" JSONB,
    "answerSource" "AnswerSource" NOT NULL DEFAULT 'UNVERIFIED',
    "aiExplanation" TEXT,
    "topic" TEXT,
    "difficulty" TEXT,
    "pageNumber" INTEGER,
    "extractionStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Question_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuestionAttempt" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "submittedAnswer" JSONB NOT NULL,
    "isCorrect" BOOLEAN,
    "timeTakenSeconds" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuestionAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MockTest" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "courseCode" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "totalMarks" DOUBLE PRECISION NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submittedAt" TIMESTAMP(3),
    "score" DOUBLE PRECISION,
    "status" "MockTestStatus" NOT NULL DEFAULT 'IN_PROGRESS',

    CONSTRAINT "MockTest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MockTestQuestion" (
    "id" TEXT NOT NULL,
    "mockTestId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "selectedAnswer" JSONB,
    "marksAwarded" DOUBLE PRECISION,

    CONSTRAINT "MockTestQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Question_topic_idx" ON "Question"("topic");

-- CreateIndex
CREATE INDEX "Question_documentId_idx" ON "Question"("documentId");

-- CreateIndex
CREATE UNIQUE INDEX "Question_documentId_questionNumber_key" ON "Question"("documentId", "questionNumber");

-- CreateIndex
CREATE INDEX "QuestionAttempt_sessionId_createdAt_idx" ON "QuestionAttempt"("sessionId", "createdAt");

-- CreateIndex
CREATE INDEX "QuestionAttempt_questionId_idx" ON "QuestionAttempt"("questionId");

-- CreateIndex
CREATE INDEX "MockTest_sessionId_startedAt_idx" ON "MockTest"("sessionId", "startedAt");

-- CreateIndex
CREATE UNIQUE INDEX "MockTestQuestion_mockTestId_questionId_key" ON "MockTestQuestion"("mockTestId", "questionId");

-- CreateIndex
CREATE UNIQUE INDEX "MockTestQuestion_mockTestId_order_key" ON "MockTestQuestion"("mockTestId", "order");

-- CreateIndex
CREATE INDEX "StudyDocument_courseCode_documentType_idx" ON "StudyDocument"("courseCode", "documentType");

-- AddForeignKey
ALTER TABLE "Question" ADD CONSTRAINT "Question_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "StudyDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestionAttempt" ADD CONSTRAINT "QuestionAttempt_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MockTestQuestion" ADD CONSTRAINT "MockTestQuestion_mockTestId_fkey" FOREIGN KEY ("mockTestId") REFERENCES "MockTest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
