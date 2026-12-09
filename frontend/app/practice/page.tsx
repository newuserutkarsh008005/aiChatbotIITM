"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, CircleAlert, Play } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/data-state";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/chat/markdown-content";
import { apiErrorMessage } from "@/lib/api/client";
import { listCourses, listDocuments } from "@/lib/api/courses";
import { selectPracticeQuestions, submitPracticeAnswer } from "@/lib/api/practice";
import type { JsonValue, QuestionOption, QuestionType, StudyQuestion } from "@/lib/api/types";
import { getSessionSnapshot, subscribeSessionId } from "@/lib/session";

function isQuestionOptionArray(value: unknown): value is QuestionOption[] {
  return Array.isArray(value) && value.every(option =>
    typeof option === "object" && option !== null
    && typeof (option as QuestionOption).label === "string"
    && typeof (option as QuestionOption).text === "string"
  );
}

export default function PracticePage() {
  const sessionId = useSyncExternalStore(subscribeSessionId, getSessionSnapshot, () => null);
  const [courseCode, setCourseCode] = useState("BSCCS2003");
  const [documentId, setDocumentId] = useState("");
  const [topic, setTopic] = useState("");
  const [questionType, setQuestionType] = useState<QuestionType | "">("");
  const [difficulty, setDifficulty] = useState("");
  const [limit, setLimit] = useState(5);
  const [questions, setQuestions] = useState<StudyQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<JsonValue>("");
  const [msqAnswer, setMsqAnswer] = useState<string[]>([]);
  const [result, setResult] = useState<Awaited<ReturnType<typeof submitPracticeAnswer>> | null>(null);

  const coursesQuery = useQuery({ queryKey: ["practice-courses"], queryFn: listCourses });
  const documentsQuery = useQuery({ queryKey: ["practice-documents"], queryFn: listDocuments });
  const filteredDocuments = useMemo(() => (documentsQuery.data ?? []).filter(document =>
    document.courseCode === courseCode && ["PYQ", "QUIZ", "END_TERM"].includes(document.documentType)
  ), [documentsQuery.data, courseCode]);

  const selectMutation = useMutation({
    mutationFn: selectPracticeQuestions,
    onSuccess: data => {
      setQuestions(data.questions);
      setIndex(0);
      setAnswer("");
      setMsqAnswer([]);
      setResult(null);
    }
  });

  const submitMutation = useMutation({
    mutationFn: submitPracticeAnswer,
    onSuccess: data => setResult(data)
  });

  const current = questions[index];

  function startPractice() {
    if (!sessionId) return;
    selectMutation.mutate({
      sessionId,
      courseCode,
      documentId: documentId || undefined,
      topic: topic || undefined,
      difficulty: difficulty || undefined,
      questionType: questionType || undefined,
      limit
    });
  }

  function moveQuestion(nextIndex: number) {
    setIndex(nextIndex);
    setAnswer("");
    setMsqAnswer([]);
    setResult(null);
  }

  function submitAnswer() {
    if (!sessionId || !current) return;
    const submittedAnswer: JsonValue = current.questionType === "MSQ" ? msqAnswer : answer;
    submitMutation.mutate({
      sessionId,
      questionId: current.id,
      answer: submittedAnswer,
      timeTakenSeconds: 0
    });
  }

  function toggleMsq(label: string) {
    setMsqAnswer(currentLabels => currentLabels.includes(label)
      ? currentLabels.filter(value => value !== label)
      : [...currentLabels, label]
    );
  }

  return (
    <div className="feature-page">
      <PageHeader eyebrow="Question practice" title="Practice" description="Answer real extracted questions and receive verified or clearly unverified feedback." />

      <div className="practice-layout">
        <aside className="practice-controls">
          <label className="filter-control"><span>Course</span><select value={courseCode} onChange={event => { setCourseCode(event.target.value); setDocumentId(""); }}>{(coursesQuery.data ?? []).map(course => <option value={course.courseCode} key={course.courseCode}>{course.courseCode} · {course.courseName}</option>)}</select></label>
          <label className="filter-control"><span>Paper</span><select value={documentId} onChange={event => setDocumentId(event.target.value)}><option value="">All papers</option>{filteredDocuments.map(document => <option value={document.id} key={document.id}>{document.title}</option>)}</select></label>
          <label className="filter-control"><span>Topic</span><input value={topic} onChange={event => setTopic(event.target.value)} placeholder="Optional topic" /></label>
          <label className="filter-control"><span>Question type</span><select value={questionType} onChange={event => setQuestionType(event.target.value as QuestionType)}><option value="">All types</option>{["MCQ", "MSQ", "NAT", "SUBJECTIVE", "UNKNOWN"].map(type => <option value={type} key={type}>{type}</option>)}</select></label>
          <label className="filter-control"><span>Difficulty</span><select value={difficulty} onChange={event => setDifficulty(event.target.value)}><option value="">All difficulties</option>{["EASY", "MEDIUM", "HARD", "UNKNOWN"].map(value => <option value={value} key={value}>{value}</option>)}</select></label>
          <label className="filter-control"><span>Number of questions</span><input type="number" min="1" max="50" value={limit} onChange={event => setLimit(Math.min(50, Math.max(1, Number(event.target.value) || 1)))} /></label>
          <Button type="button" onClick={startPractice} disabled={!sessionId || selectMutation.isPending}><Play />{selectMutation.isPending ? "Selecting…" : "Start practice"}</Button>
          {selectMutation.isError && <small className="inline-error">{apiErrorMessage(selectMutation.error)}</small>}
        </aside>

        <section className="practice-workspace">
          {!current ? (
            questions.length === 0 && selectMutation.isSuccess
              ? <EmptyState title="No questions matched" description="Change a filter or select a paper with extracted questions." />
              : <div className="practice-empty"><span>Choose filters and start a practice set.</span></div>
          ) : (
            <>
              <div className="practice-progress"><span>Question {index + 1} of {questions.length}</span><div><i style={{ width: `${((index + 1) / questions.length) * 100}%` }} /></div></div>
              <article className="practice-question-card">
                <div className="question-card-meta"><span>{current.questionType}</span>{current.marks != null && <span>{current.marks} marks</span>}{current.needsReview && <span className="review-marker"><CircleAlert />Review</span>}</div>
                <MarkdownContent content={current.questionText} />

                {current.questionType === "MCQ" && isQuestionOptionArray(current.options) && (
                  <div className="answer-options">{current.options.map(option => <label key={option.label}><input type="radio" name="mcq" value={option.label} checked={answer === option.label} onChange={() => setAnswer(option.label)} /><strong>{option.label}</strong><span>{option.text || "Missing option text"}</span></label>)}</div>
                )}

                {current.questionType === "MSQ" && isQuestionOptionArray(current.options) && (
                  <div className="answer-options">{current.options.map(option => <label key={option.label}><input type="checkbox" checked={msqAnswer.includes(option.label)} onChange={() => toggleMsq(option.label)} /><strong>{option.label}</strong><span>{option.text || "Missing option text"}</span></label>)}</div>
                )}

                {(current.questionType === "NAT" || current.questionType === "SUBJECTIVE" || current.questionType === "UNKNOWN") && (
                  current.questionType === "SUBJECTIVE" || current.questionType === "UNKNOWN"
                    ? <textarea className="answer-textarea" value={typeof answer === "string" ? answer : ""} onChange={event => setAnswer(event.target.value)} placeholder="Write your answer" />
                    : <input className="answer-input" value={typeof answer === "string" ? answer : ""} onChange={event => setAnswer(event.target.value)} placeholder="Enter a number" inputMode="decimal" />
                )}

                <div className="practice-actions">
                  <Button variant="outline" size="sm" disabled={index <= 0} onClick={() => moveQuestion(index - 1)}><ChevronLeft />Previous</Button>
                  <Button type="button" disabled={submitMutation.isPending || result !== null} onClick={submitAnswer}>{submitMutation.isPending ? "Submitting…" : result ? "Submitted" : "Submit answer"}</Button>
                  <Button variant="outline" size="sm" disabled={index >= questions.length - 1} onClick={() => moveQuestion(index + 1)}>Next<ChevronRight /></Button>
                </div>

                {submitMutation.isError && <div className="inline-error"><CircleAlert />{apiErrorMessage(submitMutation.error)}</div>}
                {result && (
                  <section className={`practice-result evaluation-${result.evaluation.toLowerCase()}`}>
                    <strong>{result.evaluation === "CORRECT" ? "Correct" : result.evaluation === "INCORRECT" ? "Incorrect" : "Not automatically evaluated"}</strong>
                    {result.question.answerSource === "OFFICIAL" && result.question.officialAnswer !== null && <p><b>Official answer:</b> {JSON.stringify(result.question.officialAnswer)}</p>}
                    {result.question.answerSource === "AI_GENERATED" && result.question.aiSuggestedAnswer !== null && <p><b>AI-generated suggestion:</b> {JSON.stringify(result.question.aiSuggestedAnswer)} — not an official answer.</p>}
                    {result.explanation?.explanation && <p>{result.explanation.explanation}</p>}
                  </section>
                )}
              </article>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
