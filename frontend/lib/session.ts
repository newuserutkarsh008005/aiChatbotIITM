const ACTIVE_SESSION_KEY = "iitm-ai-tutor.session-id";
const RECENT_SESSIONS_KEY = "iitm-ai-tutor.recent-sessions";
const MAX_RECENT_SESSIONS = 24;

export interface RecentSession {
  id: string;
  createdAt: string;
}

let fallbackSessionId: string | null = null;
let fallbackSessions: RecentSession[] = [];
const listeners = new Set<() => void>();

function createUuid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
}

export function getOrCreateSessionId(): string | null {
  if (typeof window === "undefined") return null;

  try {
    const stored = window.localStorage.getItem(ACTIVE_SESSION_KEY);
    if (stored) {
      rememberSession(stored);
      return stored;
    }
    const sessionId = createUuid();
    window.localStorage.setItem(ACTIVE_SESSION_KEY, sessionId);
    rememberSession(sessionId);
    notifySessionChange();
    return sessionId;
  } catch {
    fallbackSessionId ??= createUuid();
    rememberSession(fallbackSessionId);
    return fallbackSessionId;
  }
}

export function createNewSession(): string | null {
  if (typeof window === "undefined") return null;
  const sessionId = createUuid();
  try {
    window.localStorage.setItem(ACTIVE_SESSION_KEY, sessionId);
  } catch {
    fallbackSessionId = sessionId;
  }
  rememberSession(sessionId);
  notifySessionChange();
  return sessionId;
}

export function activateSession(sessionId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ACTIVE_SESSION_KEY, sessionId);
  } catch {
    fallbackSessionId = sessionId;
  }
  rememberSession(sessionId);
  notifySessionChange();
}

export function getSessionSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ACTIVE_SESSION_KEY) || fallbackSessionId;
  } catch {
    return fallbackSessionId;
  }
}

export function getRecentSessionsSnapshot(): string {
  return JSON.stringify(readRecentSessions());
}

export function subscribeSessionId(listener: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const onStorage = (event: StorageEvent) => {
    if (event.key === ACTIVE_SESSION_KEY || event.key === RECENT_SESSIONS_KEY) listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  getOrCreateSessionId();
  queueMicrotask(listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function notifySessionChange() {
  listeners.forEach((listener) => listener());
}

function readRecentSessions(): RecentSession[] {
  if (typeof window === "undefined") return [];
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(RECENT_SESSIONS_KEY) || "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is RecentSession =>
      Boolean(item)
      && typeof item.id === "string"
      && typeof item.createdAt === "string",
    ).slice(0, MAX_RECENT_SESSIONS);
  } catch {
    return fallbackSessions;
  }
}

function writeRecentSessions(sessions: RecentSession[]) {
  fallbackSessions = sessions.slice(0, MAX_RECENT_SESSIONS);
  try {
    window.localStorage.setItem(RECENT_SESSIONS_KEY, JSON.stringify(fallbackSessions));
  } catch {
    return;
  }
}

function rememberSession(id: string) {
  const existing = readRecentSessions().find((session) => session.id === id);
  const sessions = [
    { id, createdAt: existing?.createdAt ?? new Date().toISOString() },
    ...readRecentSessions().filter((session) => session.id !== id),
  ];
  writeRecentSessions(sessions);
}
