"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Menu,
  MessageCircleMore,
  NotebookPen,
  Plus,
  ShieldCheck,
  Timer,
  X,
} from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { activateSession, createNewSession, getRecentSessionsSnapshot, getSessionSnapshot, subscribeSessionId, type RecentSession } from "@/lib/session";

const navigation = [
  { href: "/chat", label: "Chat", Icon: MessageCircleMore },
  { href: "/courses", label: "Courses", Icon: BookOpen },
  { href: "/practice", label: "Practice", Icon: NotebookPen },
  { href: "/mock-tests", label: "Mock Tests", Icon: Timer },
  { href: "/analytics", label: "Analytics", Icon: ChartNoAxesCombined },
  { href: "/admin/content", label: "Admin", Icon: ShieldCheck },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const sessionId = useSyncExternalStore(subscribeSessionId, getSessionSnapshot, () => null);
  const recentSnapshot = useSyncExternalStore(subscribeSessionId, getRecentSessionsSnapshot, () => "[]");
  const recentSessions = parseRecentSessions(recentSnapshot);
  const currentPage = navigation.find((item) => item.href === pathname) ?? navigation[0];

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <div className={`app-workspace${collapsed ? " app-workspace-collapsed" : ""}`}>
      {mobileOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside className={`workspace-sidebar${collapsed ? " is-collapsed" : ""}${mobileOpen ? " is-mobile-open" : ""}`}>
        <div className="brand-row">
          <Link className="brand-mark" href="/chat" aria-label="IITM AI Personal Tutor home">
            <GraduationCap size={20} strokeWidth={1.8} aria-hidden="true" />
          </Link>
          {!collapsed && (
            <Link href="/chat" className="brand-copy">
              <span>IITM Tutor</span>
              <small>Personal learning space</small>
            </Link>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="sidebar-collapse-button"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((value) => !value)}
          >
            {collapsed ? <ChevronRight /> : <ChevronLeft />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="sidebar-mobile-close"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          >
            <X />
          </Button>
        </div>

        <div className="nav-caption">Workspace</div>
        <nav className="primary-navigation" aria-label="Main navigation">
          {navigation.map(({ href, label, Icon }) => {
            const active = pathname === href || (href !== "/chat" && pathname.startsWith(`${href}/`));
            return (
              <Link
                href={href}
                key={href}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? label : undefined}
                aria-current={active ? "page" : undefined}
                className={`navigation-link${active ? " is-active" : ""}${collapsed ? " is-icon-only" : ""}`}
              >
                <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                {!collapsed && <span>{label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-new-chat">
          <Button
            type="button"
            variant="outline"
            className="new-chat-button"
            title={collapsed ? "New chat" : undefined}
            onClick={() => {
              createNewSession();
              setMobileOpen(false);
              if (pathname !== "/chat") router.push("/chat");
            }}
          >
            <Plus size={16} />
            {!collapsed && <span>New chat</span>}
          </Button>
        </div>

        {!collapsed && recentSessions.length > 0 && pathname === "/chat" && (
          <div className="conversation-history">
            <div className="conversation-history-heading"><span>Recent chats</span></div>
            <div className="conversation-history-list">
              {recentSessions.slice(0, 6).map((session, index) => (
                <button
                  type="button"
                  key={session.id}
                  className={`conversation-history-item${session.id === sessionId ? " is-active" : ""}`}
                  onClick={() => activateSession(session.id)}
                >
                  <MessageCircleMore size={15} />
                  <span>{index === 0 && session.id === sessionId ? "Current conversation" : `Conversation ${recentSessions.length - index}`}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="sidebar-bottom">
          <div className={`theme-row${collapsed ? " is-icon-only" : ""}`}>
            {!collapsed && <span className="sidebar-bottom-label">Appearance</span>}
            <ThemeSwitcher compact={collapsed} />
          </div>
          <div className="session-indicator" title={sessionId ?? "Preparing anonymous session"}>
            <span className="session-dot" aria-hidden="true" />
            {!collapsed && (
              <span className="session-copy">
                <strong>Anonymous session</strong>
                <small>{sessionId ? sessionId.slice(0, 12) : "Preparing…"}</small>
              </span>
            )}
          </div>
        </div>
      </aside>

      <div className="workspace-frame">
        <header className="workspace-header">
          <div className="header-leading">
            <Button
              variant="ghost"
              size="icon"
              className="mobile-menu-button"
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
            >
              <Menu />
            </Button>
            <div className="header-context">
              <span className="header-brand">IITM AI Personal Tutor</span>
              <span className="header-divider" aria-hidden="true">/</span>
              <span className="header-page">{currentPage.label}</span>
            </div>
          </div>
          <div className="header-trailing">
            <span className="header-session">Personal workspace</span>
          </div>
        </header>
        <main className={`workspace-content${pathname === "/chat" ? " chat-content" : ""}`} id="main-content">{children}</main>
      </div>
    </div>
  );
}

function parseRecentSessions(snapshot: string): RecentSession[] {
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is RecentSession =>
      Boolean(value)
      && typeof value === "object"
      && "id" in value
      && typeof value.id === "string"
      && "createdAt" in value
      && typeof value.createdAt === "string"
    ).slice(0, 8);
  } catch {
    return [];
  }
}
