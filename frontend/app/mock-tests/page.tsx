"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, CircleAlert, Clock3, Flag, Send, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/chat/markdown-content";
import { apiErrorMessage } from "@/lib/api/client";
import { listCourses, listDocuments } from "@/lib/api/courses";
import { startMockTest, submitMockTest } from "@/lib/api/mock";
import type { JsonValue, MockTestStartResponse } from "@/lib/api/types";
import { getSessionSnapshot, subscribeSessionId } from "@/lib/session";

interface StoredMockAnswers {
  selected: Record<string, JsonValue>;
  marked: string[];
}

export default function MockTestsPage() {
  const sessionId = useSyncExternalStore(subscribeSessionId, getSessionSnapshot, () => null);
  const [courseCode, setCourseCode] = useState("BSCCS2003");
  const [documentId, setDocumentId] = useState("");
  const [duration, setDuration] = useState(60);
  const [questionCount, setQuestionCount] = useState(10);
  const [title, setTitle] = useState("MAD1 Practice Mock");
  const [activeMock, setActiveMock] = useState<MockTestStartResponse | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [now, setNow] = useState(0);
  const [answers, setAnswers] = useState<Record<string, JsonValue>>({});
  const [marked, setMarked] = useState<string[]>([]);
  const [result, setResult] = useState<Awaited<ReturnType<typeof submitMockTest>> | null>(null);

  const coursesQuery = useQuery({ queryKey: ["mock-courses"], queryFn: listCourses });
  const documentsQuery = useQuery({ queryKey: ["mock-documents"], queryFn: listDocuments });

  const filteredDocuments = useMemo(() => (documentsQuery.data ?? []).filter(document =>
    document.courseCode === courseCode && ["PYQ", "QUIZ", "END_TERM"].includes(document.documentType)
  ), [documentsQuery.data, courseCode]);

  useEffect(() => {
    if (!activeMock || activeMock.status !== "IN_PROGRESS") return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [activeMock]);

  useEffect(() => {
    if (!activeMock) return;
    const storageKey = `iitm-ai-tutor.mock.${activeMock.id}`;
    try { localStorage.setItem(storageKey, JSON.stringify({ selected: answers, marked })); } catch {}
  }, [activeMock, answers, marked]);

  const startMutation = useMutation({
    mutationFn: startMockTest,
    onSuccess: mock => {
      setActiveMock(mock);
      setQuestionIndex(0);
      setAnswers({});
      setMarked([]);
      setResult(null);
      setNow(Date.now());
      const storageKey = `iitm-ai-tutor.mock.${mock.id}`;
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(storageKey) || "null");
        if (saved && typeof saved === "object" && "selected" in saved && "marked" in saved) {
          const stored = saved as StoredMockAnswers;
          setAnswers(stored.selected);
          setMarked(stored.marked);
        }
      } catch {}
    }
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!activeMock || !sessionId) throw new Error("Mock test is not ready for submission.");
      const payload = activeMock.questions.map(item => ({
        questionId: item.question.id,
        answer: answers[item.question.id] ?? null
      }));
      return submitMockTest(activeMock.id, sessionId, payload);
    },
    onSuccess: data => setResult(data)
  });

  const current = activeMock?.questions[questionIndex];
  const deadline = activeMock ? new Date(activeMock.startedAt).getTime() + activeMock.durationMinutes * 60_000 : 0;
  const remainingSeconds = activeMock ? Math.max(0, Math.ceil((deadline - now) / 1000)) : 0;
  const expired = activeMock ? remainingSeconds === 0 : false;
  const hours = Math.floor(remainingSeconds / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const seconds = remainingSeconds % 60;

  function setCurrentAnswer(value: JsonValue) {
    if (!current) return;
    setAnswers(existing => ({ ...existing, [current.question.id]: value }));
  }

  function toggleCurrentMark() {
    if (!current) return;
    setMarked(existing => existing.includes(current.question.id)
      ? existing.filter(id => id !== current.question.id)
      : [...existing, current.question.id]
    );
  }

  function clearCurrentAnswer() {
    if (!current) return;
    setAnswers(existing => {
      const copy = { ...existing };
      delete copy[current.question.id];
      return copy;
    });
  }

  async function confirmSubmit() {
    if (!activeMock) return;
    if (!window.confirm("Submit this mock test now? Submitted results cannot be changed.")) return;
    submitMutation.mutate();
  }

  return (
    <div className="feature-page">
      <PageHeader eyebrow="Timed assessment" title="Mock tests" description="Create an ordered server-backed mock test and submit only once." />

      {!activeMock && (
        <section className="mock-setup">
          <div className="mock-setup-grid">
            <label className="filter-control"><span>Course</span><select value={courseCode} onChange={event => { setCourseCode(event.target.value); setDocumentId(""); }}>{(coursesQuery.data ?? []).map(course => <option value={course.courseCode} key={course.courseCode}>{course.courseCode} · {course.courseName}</option>)}</select></label>
            <label className="filter-control"><span>Paper</span><select value={documentId} onChange={event => setDocumentId(event.target.value)}><option value="">Available questions</option>{filteredDocuments.map(document => <option value={document.id} key={document.id}>{document.title}</option>)}</select></label>
            <label className="filter-control"><span>Title</span><input value={title} onChange={event => setTitle(event.target.value)} /></label>
            <label className="filter-control"><span>Duration</span><input type="number" min="1" max="600" value={duration} onChange={event => setDuration(Math.min(600, Math.max(1, Number(event.target.value) || 1)))} /><small>minutes</small></label>
            <label className="filter-control"><span>Questions</span><input type="number" min="1" max="100" value={questionCount} onChange={event => setQuestionCount(Math.min(100, Math.max(1, Number(event.target.value) || 1)))} /></label>
          </div>
          <Button type="button" disabled={!sessionId || startMutation.isPending} onClick={() => sessionId && startMutation.mutate({ sessionId, courseCode, documentId: documentId || undefined, title, questionCount, durationMinutes: duration })}>{startMutation.isPending ? "Creating test…" : "Start mock test"}</Button>
          {startMutation.isError && <div className="inline-error"><CircleAlert />{apiErrorMessage(startMutation.error)}</div>}
        </section>
      )}

      {activeMock && result && (
        <section className="mock-result">
          <p className="page-eyebrow">Mock result</p>
          <h2>{result.mock.status}</h2>
          <div className="mock-score"><strong>{result.mock.score ?? 0}</strong><span>score</span></div>
          {result.expired && <p className="data-error">This submission was received after the configured deadline.</p>}
          <Button variant="outline" onClick={() => { setActiveMock(null); setResult(null); }}>Create another mock</Button>
        </section>
      )}

      {activeMock && !result && (
        <div className="mock-exam-layout">
          <section className="mock-question-panel">
            <header className="mock-exam-header">
              <div><p className="page-eyebrow">{activeMock.title}</p><h2>Question {questionIndex + 1} of {activeMock.questions.length}</h2></div>
              <div className={`mock-timer${remainingSeconds < 300 ? " is-low" : ""}`}><Clock3 /><strong>{hours > 0 ? `${hours}:` : ""}{String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}</strong></div>
            </header>

            {current && (
              <article className="mock-question-card">
                <div className="question-card-meta"><span>{current.question.questionType}</span>{current.marksPossible != null && <span>{current.marksPossible} marks</span>}{current.question.needsReview && <span className="review-marker"><CircleAlert />Review</span>}</div>
                <MarkdownContent content={current.question.questionText} />

                {current.question.questionType === "MCQ" && Array.isArray(current.question.options) && (
                  <div className="answer-options">{current.question.options.map(option => <label key={option.label}><input type="radio" name="mock-mcq" checked={answers[current.question.id] === option.label} onChange={() => setCurrentAnswer(option.label)} /><strong>{option.label}</strong><span>{option.text || "Missing option text"}</span></label>)}</div>
                )}

                {current.question.questionType === "MSQ" && Array.isArray(current.question.options) && (
                  <div className="answer-options">{current.question.options.map(option => { const selected = Array.isArray(answers[current.question.id]) ? (answers[current.question.id] as unknown[]).includes(option.label) : false; return <label key={option.label}><input type="checkbox" checked={selected} onChange={event => { const existing = isArrayAnswer(answers[current.question.id]) ? [...answers[current.question.id] as string[]] : []; setCurrentAnswer(event.target.checked ? [...existing, option.label] : existing.filter(label => label !== option.label)); }} /><strong>{option.label}</strong><span>{option.text || "Missing option text"}</span></label>; })}</div>
                )}

                {(current.question.questionType === "NAT" || current.question.questionType === "SUBJECTIVE" || current.question.questionType === "UNKNOWN") && (
                  current.question.questionType === "SUBJECTIVE" || current.question.questionType === "UNKNOWN"
                    ? <textarea className="answer-textarea" value={typeof answers[current.question.id] === "string" ? answers[current.question.id] as string : ""} onChange={event => setCurrentAnswer(event.target.value)} placeholder="Write your answer" />
                    : <input className="answer-input" value={typeof answers[current.question.id] === "string" ? answers[current.question.id] as string : ""} onChange={event => setCurrentAnswer(event.target.value)} placeholder="Enter a number" />
                )}

                <div className="mock-question-actions">
                  <Button variant="outline" size="sm" onClick={toggleCurrentMark}><Flag />{marked.includes(current.question.id) ? "Unmark" : "Mark for review"}</Button>
                  <Button variant="ghost" size="sm" onClick={clearCurrentAnswer}><Trash2 />Clear response</Button>
                </div>
              </article>
            )}

            <footer className="mock-navigation">
              <Button variant="outline" size="sm" disabled={questionIndex <= 0} onClick={() => setQuestionIndex(value => value - 1)}><ChevronLeft />Previous</Button>
              <Button size="sm" disabled={expired || submitMutation.isPending} onClick={confirmSubmit}><Send />Submit test</Button>
              <Button variant="outline" size="sm" disabled={questionIndex >= activeMock.questions.length - 1} onClick={() => setQuestionIndex(value => value + 1)}>Next<ChevronRight /></Button>
            </footer>
            {submitMutation.isError && <div className="inline-error"><CircleAlert />{apiErrorMessage(submitMutation.error)}</div>}
          </section>

          <aside className="mock-palette">
            <p className="page-eyebrow">Question navigator</p>
            <div className="mock-palette-grid">{activeMock.questions.map((item, index) => <button type="button" key={item.question.id} className={`${index === questionIndex ? "is-current" : ""}${answers[item.question.id] !== undefined ? " is-answered" : ""}${marked.includes(item.question.id) ? " is-marked" : ""}`} onClick={() => setQuestionIndex(index)}>{index + 1}</button>)}</div>
            <div className="palette-key"><span><i className="key-answered" />Answered</span><span><i className="key-marked" />Marked</span><span><i className="key-current" />Current</span></div>
          </aside>
        </div>
      )}
    </div>
  );
}

function isArrayAnswer(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === "string");
}
