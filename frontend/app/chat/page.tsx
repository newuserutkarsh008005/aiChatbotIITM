"use client";

import { Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { AlertCircle, Check, Copy, Plus, RotateCw, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/chat/markdown-content";
import { TutorVisuals } from "@/components/chat/tutor-visuals";
import { ApiError, apiErrorMessage } from "@/lib/api/client";
import { getConversationHistory, listCourseWeeks, listCourses, sendTutorMessage } from "@/lib/api/tutor";
import type { ConversationMessage, TutorChatRequest, TutorSource, TutorVisual } from "@/lib/api/types";
import {
  activateSession,
  createNewSession,
  getRecentSessionsSnapshot,
  getSessionSnapshot,
  subscribeSessionId,
  type RecentSession,
} from "@/lib/session";
import { useSearchParams } from "next/navigation";

const modeOptions = [
  { value: "LEARN", label: "Learn" },
  { value: "QUICK_REVISION", label: "Quick revision" },
  { value: "PYQ", label: "PYQ" },
  { value: "DOUBT", label: "Doubt" },
] as const;

const suggestedPrompts = [
  "Explain a difficult concept step by step.",
  "Help me solve a GATE-style question.",
  "Create a quick revision plan for an exam.",
  "Walk me through a programming problem.",
];

type TutorMode = (typeof modeOptions)[number]["value"];
type EntryState = "sending" | "sent" | "failed";

type ChatEntry = {
  id: string;
  sessionId: string;
  role: "USER" | "ASSISTANT";
  content: string;
  createdAt: string;
  visuals?: unknown;
  sources?: TutorSource[];
  provider?: string | null;
  state?: EntryState;
};

function fromHistory(message: ConversationMessage, sessionId: string): ChatEntry {
  return {
    id: message.id,
    sessionId,
    role: message.role,
    content: message.content,
    createdAt: message.createdAt,
    visuals: message.visuals,
    provider: message.provider,
    state: "sent",
  };
}

function parseRecentSessions(snapshot: string): RecentSession[] {
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is RecentSession =>
      Boolean(value)
      && typeof value.id === "string"
      && typeof value.createdAt === "string",
    );
  } catch {
    return [];
  }
}

function CopyResponseButton({ content }: { content: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }
  return (
    <Button variant="ghost" size="sm" className="copy-response-button" onClick={copy} aria-label={copied ? "Response copied" : "Copy response"}>
      {copied ? <Check /> : <Copy />}
      <span>{copied ? "Copied" : "Copy"}</span>
    </Button>
  );
}

function SourceCitations({ sources }: { sources: TutorSource[] }) {
  if (!sources.length) return null;
  return (
    <details className="source-citations">
      <summary>Sources · {sources.length}</summary>
      <ul>
        {sources.map((source, index) => (
          <li key={`${source.documentTitle}-${source.pageStart}-${index}`}>
            <strong>{source.documentTitle}</strong>
            <span>{source.courseCode}{source.weekNumber === null ? "" : ` · Week ${source.weekNumber}`} · pages {source.pageStart}–{source.pageEnd}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

function AssistantMessage({ entry }: { entry: ChatEntry }) {
  const visuals = entry.visuals as TutorVisual[] | null | undefined;
  return (
    <article className="chat-message assistant-message">
      <div className="assistant-mark" aria-hidden="true"><Sparkles size={16} /></div>
      <div className="assistant-message-content">
        <div className="message-meta"><strong>Tutor</strong>{entry.provider && <span>{entry.provider}</span>}</div>
        <MarkdownContent content={entry.content} />
        <TutorVisuals value={visuals} />
        {entry.sources && <SourceCitations sources={entry.sources} />}
        <CopyResponseButton content={entry.content} />
      </div>
    </article>
  );
}

function UserMessage({ entry }: { entry: ChatEntry }) {
  return (
    <article className={`chat-message user-message${entry.state === "failed" ? " is-failed" : ""}`}>
      <div className="user-message-content">
        <p>{entry.content}</p>
        {entry.state === "sending" && <span className="message-state">Sending…</span>}
        {entry.state === "failed" && <span className="message-state failed-state">Not confirmed by the tutor service</span>}
      </div>
    </article>
  );
}

function TypingIndicator() {
  return (
    <div className="typing-indicator" role="status" aria-live="polite">
      <span className="assistant-mark" aria-hidden="true"><Sparkles size={16} /></span>
      <span>Tutor is thinking</span><i /><i /><i />
    </div>
  );
}

function HistoryError({ onReload, message }: { onReload: () => void; message: string }) {
  return (
    <div className="chat-history-error" role="alert">
      <span className="chat-history-error-icon"><AlertCircle size={18} aria-hidden="true" /></span>
      <strong>Couldn’t load this conversation</strong>
      <p>{message}</p>
      <Button variant="outline" size="sm" onClick={onReload}><RotateCw />Reload history</Button>
    </div>
  );
}

function ChatExperience() {
  const sessionId = useSyncExternalStore(subscribeSessionId, getSessionSnapshot, () => null);
  const recentSnapshot = useSyncExternalStore(subscribeSessionId, getRecentSessionsSnapshot, () => "[]");
  const recentSessions = parseRecentSessions(recentSnapshot);
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<TutorMode>("LEARN");
  const [courseCode, setCourseCode] = useState(() => searchParams.get("course") || "");
  const [weekNumber, setWeekNumber] = useState(() => searchParams.get("week") || "");
  const [draft, setDraft] = useState("");
  const [localEntries, setLocalEntries] = useState<ChatEntry[]>([]);
  const [sendError, setSendError] = useState<string | null>(null);
  const tailRef = useRef<HTMLDivElement>(null);
  const scrollRegionRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const coursesQuery = useQuery({
    queryKey: ["tutor-courses"],
    queryFn: listCourses,
    retry: 1,
  });
  const weeksQuery = useQuery({
    queryKey: ["tutor-course-weeks", courseCode],
    queryFn: () => listCourseWeeks(courseCode),
    enabled: Boolean(courseCode),
    retry: 1,
  });
  const historyQuery = useQuery({
    queryKey: ["tutor-history", sessionId],
    queryFn: async () => {
      if (!sessionId) return null;
      try {
        return await getConversationHistory(sessionId);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    enabled: Boolean(sessionId),
    retry: false,
  });

  const sendMutation = useMutation({ mutationFn: sendTutorMessage });
  const persistedEntries = useMemo(
    () => (historyQuery.data?.messages ?? []).map((message) => fromHistory(message, sessionId ?? "")),
    [historyQuery.data, sessionId]
  );
  const persistedMessageCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of persistedEntries) {
      const key = `${entry.role}\u0000${entry.content}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [persistedEntries]);
  const unresolvedLocalEntries = useMemo(() => {
    const counts = new Map<string, number>(persistedMessageCounts);
    return localEntries.filter((entry) => {
      if (entry.sessionId !== sessionId) return false;
      const key = `${entry.role}\u0000${entry.content}`;
      const matchingPersistedCount = counts.get(key) ?? 0;
      if (matchingPersistedCount === 0) return true;
      counts.set(key, matchingPersistedCount - 1);
      return false;
    });
  }, [localEntries, persistedMessageCounts, sessionId]);

  const entries = useMemo(
    () => [...persistedEntries, ...unresolvedLocalEntries],
    [persistedEntries, unresolvedLocalEntries]
  );

  useEffect(() => {
    const region = scrollRegionRef.current;
    if (!region) return;

    const frame = window.requestAnimationFrame(() => {
      region.scrollTo({ top: region.scrollHeight, behavior: "auto" });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [entries.length, sendMutation.isPending, historyQuery.isLoading]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "36px";
    textarea.style.height = `${Math.min(Math.max(textarea.scrollHeight, 36), 180)}px`;
  }, [draft]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || !sessionId || sendMutation.isPending) return;

    const localId = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    setSendError(null);
    setLocalEntries((current) => [...current, {
      id: localId,
      sessionId,
      role: "USER",
      content: message,
      createdAt,
      state: "sending",
    }]);

    const request: TutorChatRequest = {
      sessionId,
      message,
      mode,
      ...(courseCode ? { courseCode } : {}),
      ...(weekNumber ? { weekNumber: Number(weekNumber) } : {}),
    };

    try {
      const response = await sendMutation.mutateAsync(request);
      setLocalEntries((current) => [
        ...current.map((entry) => entry.id === localId ? { ...entry, state: "sent" as const } : entry),
        {
          id: crypto.randomUUID(),
          sessionId,
          role: "ASSISTANT",
          content: response.answer,
          createdAt: new Date().toISOString(),
          visuals: response.visuals,
          sources: response.sources,
          provider: response.provider,
          state: "sent",
        },
      ]);
      setDraft("");
    } catch (error) {
      setLocalEntries((current) => current.map((entry) => entry.id === localId ? { ...entry, state: "failed" } : entry));
      setSendError(apiErrorMessage(error));
    }
  }

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  function startNewChat() {
    createNewSession();
    setDraft("");
    setSendError(null);
  }

  const courseName = coursesQuery.data?.find((course) => course.courseCode === courseCode)?.courseName;
  const weekNumbers = [...new Set((weeksQuery.data ?? []).flatMap((document) => document.weekNumber === null ? [] : [document.weekNumber]))].sort((a, b) => a - b);
  const isEmpty = !historyQuery.isLoading && entries.length === 0;

  return (
    <div className="chat-page">
      <div className="chat-controls">
        <div className="chat-session-controls">
          {recentSessions.length > 1 && sessionId && (
            <label className="recent-session-select">
              <span className="sr-only">Recent conversations</span>
              <select aria-label="Recent conversations" value={sessionId} onChange={(event) => activateSession(event.target.value)}>
                {recentSessions.map((session) => <option key={session.id} value={session.id}>Chat · {new Date(session.createdAt).toLocaleDateString()}</option>)}
              </select>
            </label>
          )}
          <Button variant="outline" size="sm" onClick={startNewChat} disabled={!sessionId}>
            <Plus />New chat
          </Button>
        </div>
      </div>

      {coursesQuery.isError && <p className="context-warning" role="status">Course choices could not be loaded. You can still chat without a course context.</p>}
      {courseCode && weeksQuery.isError && <p className="context-warning" role="status">Week choices could not be loaded for {courseCode}; week context is omitted.</p>}
      {courseName && <p className="selected-context">Context: {courseName}{weekNumber ? ` · Week ${weekNumber}` : ""}</p>}

      <div className="chat-scroll-region" ref={scrollRegionRef}>
        {historyQuery.isLoading && <div className="chat-loading-history" role="status">Loading this conversation…</div>}
        {historyQuery.isError && (
          <HistoryError message={apiErrorMessage(historyQuery.error)} onReload={() => void historyQuery.refetch()} />
        )}
        {isEmpty && !historyQuery.isError && (
          <section className="chat-empty-state">
            <div className="empty-mark"><Sparkles size={20} aria-hidden="true" /></div>
            <p className="empty-eyebrow">IIT Madras · Personal tutor</p>
            <h1>What would you like to learn today?</h1>
            <p className="empty-description">Get clear explanations, practice problems and structured revision grounded in your IIT Madras course material.</p>
            <div className="suggested-prompts">
              {suggestedPrompts.map((prompt) => (
                <button type="button" key={prompt} onClick={() => setDraft(prompt)}>{prompt}</button>
              ))}
            </div>
          </section>
        )}
        <div className={`chat-message-list${entries.length === 0 && !sendMutation.isPending ? " is-empty" : ""}`} role="log" aria-label="Conversation" aria-live="polite" aria-relevant="additions text">
          {entries.map((entry) => entry.role === "USER"
            ? <UserMessage key={entry.id} entry={entry} />
            : <AssistantMessage key={entry.id} entry={entry} />)}
          {sendMutation.isPending && <TypingIndicator />}
          <div ref={tailRef} />
        </div>
      </div>

      <div className="chat-composer-region">
        {sendError && (
          <div className="send-error" role="alert">
            <span>{sendError} Your question remains in the composer. The server may have received it before the connection failed, so automatic retry is disabled.</span>
          </div>
        )}
        <form className="chat-composer" onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor="tutor-message">Message the tutor</label>
          <textarea
            ref={textareaRef}
            id="tutor-message"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleComposerKeyDown}
            placeholder={sessionId ? "Message the tutor…" : "Preparing your anonymous session…"}
            rows={1}
            maxLength={8000}
            disabled={!sessionId || sendMutation.isPending}
            aria-describedby="composer-hint"
          />
          <div className="composer-footer">
            <div className="chat-context-selectors" aria-label="Tutor context">
              <label className="context-control">
                <span>Mode</span>
                <select value={mode} onChange={(event) => setMode(event.target.value as TutorMode)}>
                  {modeOptions.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
                </select>
              </label>
              <label className="context-control course-control">
                <span>Course</span>
                <select value={courseCode} onChange={(event) => { setCourseCode(event.target.value); setWeekNumber(""); }}>
                  <option value="">General</option>
                  {(coursesQuery.data ?? []).map((course) => <option key={course.courseCode} value={course.courseCode}>{course.courseCode} · {course.courseName}</option>)}
                </select>
              </label>
              {courseCode && (
                <label className="context-control week-control">
                  <span>Week</span>
                  <select value={weekNumber} onChange={(event) => setWeekNumber(event.target.value)} disabled={weeksQuery.isLoading || weekNumbers.length === 0}>
                    <option value="">All weeks</option>
                    {weekNumbers.map((week) => <option value={week} key={week}>Week {week}</option>)}
                  </select>
                </label>
              )}
            </div>
            <span id="composer-hint" className="sr-only">Choose the tutor mode and course context for this message.</span>
            <div className="composer-actions">
              <span className="composer-shortcut">Enter to send · Shift+Enter for newline</span>
              <Button type="submit" size="icon" aria-label="Send message" disabled={!draft.trim() || !sessionId || sendMutation.isPending}>
                <Send />
              </Button>
            </div>
          </div>
        </form>
        <p className="chat-disclaimer">The tutor can make mistakes. Check important answers against your course materials.</p>
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="chat-loading-history" role="status">Loading tutor workspace…</div>}>
      <ChatExperience />
    </Suspense>
  );
}
