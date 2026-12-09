"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/data-state";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/chat/markdown-content";
import { apiErrorMessage } from "@/lib/api/client";
import { getPyqQuestion, listPyqDocuments, listPyqQuestions, listPyqTopics, preparePyq } from "@/lib/api/pyq";

const courseCode = "BSCCS2003";

export default function PyqPage() {
  const [documentId, setDocumentId] = useState("");
  const [topic, setTopic] = useState("");
  const [questionType, setQuestionType] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [page, setPage] = useState(1);
  const [selectedQuestionId, setSelectedQuestionId] = useState("");

  const documentsQuery = useQuery({ queryKey: ["pyq-documents", courseCode], queryFn: () => listPyqDocuments({ courseCode }) });
  const topicsQuery = useQuery({ queryKey: ["pyq-topics", courseCode, documentId], queryFn: () => listPyqTopics({ courseCode, documentId: documentId || undefined }) });
  const preparationQuery = useQuery({ queryKey: ["pyq-prepare", courseCode, documentId], queryFn: () => preparePyq({ courseCode, documentId: documentId || undefined }) });
  const questionsQuery = useQuery({
    queryKey: ["pyq-questions", courseCode, documentId, topic, questionType, difficulty, page],
    queryFn: () => listPyqQuestions({
      courseCode,
      documentId: documentId || undefined,
      topic: topic || undefined,
      difficulty: difficulty || undefined,
      questionType: questionType || undefined,
      page,
      limit: 20
    })
  });
  const detailQuery = useQuery({
    queryKey: ["pyq-question", selectedQuestionId],
    queryFn: () => getPyqQuestion(selectedQuestionId),
    enabled: Boolean(selectedQuestionId)
  });

  const selectedDocument = useMemo(
    () => documentsQuery.data?.find(document => document.id === documentId),
    [documentsQuery.data, documentId]
  );

  return (
    <div className="feature-page">
      <PageHeader
        eyebrow="Exam preparation"
        title="PYQ question bank"
        description="Browse real extracted papers and review official, AI-generated or unverified answer provenance."
      />

      <div className="pyq-layout">
        <aside className="pyq-sidebar">
          <label className="filter-control">
            <span>Paper</span>
            <select value={documentId} onChange={event => { setDocumentId(event.target.value); setPage(1); setTopic(""); }}>
              <option value="">All papers</option>
              {(documentsQuery.data ?? []).map(document => <option value={document.id} key={document.id}>{document.title}</option>)}
            </select>
          </label>

          <label className="filter-control">
            <span>Topic</span>
            <select value={topic} onChange={event => { setTopic(event.target.value); setPage(1); }}>
              <option value="">All topics</option>
              {(topicsQuery.data ?? []).filter(item => item.topic).map(item => <option value={item.topic || ""} key={item.topic}>{item.topic} · {item.questionCount}</option>)}
            </select>
          </label>

          <label className="filter-control">
            <span>Question type</span>
            <select value={questionType} onChange={event => { setQuestionType(event.target.value); setPage(1); }}>
              <option value="">All types</option>
              {["MCQ", "MSQ", "NAT", "SUBJECTIVE", "UNKNOWN"].map(type => <option value={type} key={type}>{type}</option>)}
            </select>
          </label>

          <label className="filter-control">
            <span>Difficulty</span>
            <select value={difficulty} onChange={event => { setDifficulty(event.target.value); setPage(1); }}>
              <option value="">All difficulties</option>
              {["EASY", "MEDIUM", "HARD", "UNKNOWN"].map(value => <option value={value} key={value}>{value}</option>)}
            </select>
          </label>

          {preparationQuery.data && (
            <section className="preparation-summary">
              <p className="page-eyebrow">Preparation evidence</p>
              <strong>{preparationQuery.data.questionCount}</strong>
              <span>extracted questions</span>
              <small>{preparationQuery.data.reviewQuestionCount} require review</small>
              {preparationQuery.data.recommendedTopics.length > 0 && (
                <div className="recommendation-list">
                  {preparationQuery.data.recommendedTopics.slice(0, 4).map(item => <span key={item.topic}>{item.topic} · {item.questionCount}</span>)}
                </div>
              )}
            </section>
          )}
        </aside>

        <section className="question-bank">
          <div className="question-bank-heading">
            <div>
              <p className="page-eyebrow">Question bank</p>
              <h2>{selectedDocument?.title || "All MAD1 question papers"}</h2>
            </div>
            {documentsQuery.data && <span className="muted-count">{documentsQuery.data.length} papers</span>}
          </div>

          {documentsQuery.isLoading || questionsQuery.isLoading ? <LoadingState label="Loading questions" /> : null}
          {questionsQuery.isError && <ErrorState message={apiErrorMessage(questionsQuery.error)} onRetry={() => questionsQuery.refetch()} />}
          {!questionsQuery.isLoading && questionsQuery.data?.questions.length === 0 && (
            <EmptyState title="No matching questions" description="Try clearing filters or select a different paper." />
          )}

          <div className="question-list">
            {questionsQuery.data?.questions.map(question => (
              <button
                type="button"
                key={question.id}
                className={`question-card${selectedQuestionId === question.id ? " is-active" : ""}`}
                onClick={() => setSelectedQuestionId(question.id)}
              >
                <div className="question-card-meta">
                  <span>Q{question.sourceQuestionNumber || question.questionNumber}</span>
                  <span>{question.questionType}</span>
                  {question.marks != null && <span>{question.marks} marks</span>}
                  {question.needsReview && <span className="review-marker"><AlertTriangle />Review</span>}
                </div>
                <div className="question-prompt-preview"><MarkdownContent content={question.questionText} showCodeActions={false} /></div>
                <small>{question.document?.title || "Unknown paper"}{question.pageNumber ? ` · Page ${question.pageNumber}` : ""}</small>
              </button>
            ))}
          </div>

          {questionsQuery.data?.pagination && (
            <div className="pagination-controls">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(value => Math.max(1, value - 1))}><ChevronLeft />Previous</Button>
              <span>Page {page} of {Math.max(1, Math.ceil(questionsQuery.data.pagination.total / questionsQuery.data.pagination.limit))}</span>
              <Button variant="outline" size="sm" disabled={page * questionsQuery.data.pagination.limit >= questionsQuery.data.pagination.total} onClick={() => setPage(value => value + 1)}>Next<ChevronRight /></Button>
            </div>
          )}
        </section>

        {selectedQuestionId && (
          <aside className="question-detail">
            <div className="question-detail-header">
              <p className="page-eyebrow">Question detail</p>
              <Button variant="ghost" size="sm" onClick={() => setSelectedQuestionId("")}>Close</Button>
            </div>
            {detailQuery.isLoading && <LoadingState label="Loading answer context" />}
            {detailQuery.isError && <ErrorState message={apiErrorMessage(detailQuery.error)} onRetry={() => detailQuery.refetch()} />}
            {detailQuery.data && (
              <>
                <MarkdownContent content={detailQuery.data.questionText} />
                {detailQuery.data.needsReview && <div className="review-notice"><AlertTriangle />This extracted question needs manual review.</div>}
                {detailQuery.data.options && <div className="detail-options">{detailQuery.data.options.map(option => <span key={`${option.label}-${option.text}`}><strong>{option.label}</strong>{option.text || "Missing option text"}</span>)}</div>}
                {detailQuery.data.answerSource === "OFFICIAL" ? (
                  <div className="answer-panel official"><strong>Official answer</strong><span>{JSON.stringify(detailQuery.data.officialAnswer)}</span></div>
                ) : detailQuery.data.answerSource === "AI_GENERATED" ? (
                  <div className="answer-panel ai"><strong>AI-generated suggestion</strong><span>{JSON.stringify(detailQuery.data.aiSuggestedAnswer)}</span><small>Not an official answer.</small></div>
                ) : (
                  <div className="answer-panel unverified"><strong>Answer not officially verified</strong><span>No verified answer is available for automatic grading.</span></div>
                )}
                {detailQuery.data.explanation && <div className="detail-explanation"><strong>Explanation</strong><p>{detailQuery.data.explanation.explanation}</p></div>}
              </>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
