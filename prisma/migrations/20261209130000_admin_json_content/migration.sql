ALTER TABLE "StudyDocument"
  ADD COLUMN "program" TEXT,
  ADD COLUMN "academicLevel" TEXT,
  ADD COLUMN "contentCategory" TEXT,
  ADD COLUMN "sourceFormat" TEXT,
  ADD COLUMN "sourceHash" TEXT,
  ADD COLUMN "uploadedBy" TEXT,
  ADD COLUMN "contentRecordCount" INTEGER,
  ADD COLUMN "originalContent" JSONB,
  ADD COLUMN "processingStartedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "StudyDocument_courseCode_contentCategory_sourceHash_key"
  ON "StudyDocument"("courseCode", "contentCategory", "sourceHash");