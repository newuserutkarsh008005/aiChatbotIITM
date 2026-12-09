"use client";

import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/data-state";
import { apiErrorMessage } from "@/lib/api/client";
import { getAnalytics } from "@/lib/api/analytics";
import { getSessionSnapshot, subscribeSessionId } from "@/lib/session";

const courseCode = "BSCCS2003";

export default function AnalyticsPage() {
  const sessionId = useSyncExternalStore(subscribeSessionId, getSessionSnapshot, () => null);
  const analyticsQuery = useQuery({
    queryKey: ["analytics", sessionId, courseCode],
    queryFn: () => getAnalytics(sessionId as string, courseCode),
    enabled: Boolean(sessionId)
  });

  const data = analyticsQuery.data;
  const topicData = (data?.topics ?? []).map(topic => ({
    topic: topic.topic,
    accuracy: topic.accuracy === null ? 0 : Math.round(topic.accuracy * 100)
  }));
  const evaluationData = data ? [
    { name: "Correct", value: data.recentAttempts.filter(attempt => attempt.correctness === true).length },
    { name: "Incorrect", value: data.recentAttempts.filter(attempt => attempt.correctness === false).length },
    { name: "Unverified", value: data.recentAttempts.filter(attempt => attempt.correctness === null).length }
  ].filter(item => item.value > 0) : [];

  return (
    <div className="feature-page">
      <PageHeader eyebrow="Learning progress" title="Analytics" description="Real anonymous-session practice and mock-test performance. No demo data is generated." />

      {analyticsQuery.isLoading && <LoadingState label="Loading analytics" />}
      {analyticsQuery.isError && <ErrorState message={apiErrorMessage(analyticsQuery.error)} onRetry={() => analyticsQuery.refetch()} />}

      {data && (
        <>
          <section className="metric-grid">
            <article><span>Attempts</span><strong>{data.attempts}</strong><small>practice submissions</small></article>
            <article><span>Evaluated</span><strong>{data.evaluatedAttempts}</strong><small>automatically marked</small></article>
            <article><span>Accuracy</span><strong>{data.accuracy === null ? "N/A" : `${Math.round(data.accuracy * 100)}%`}</strong><small>verified answers only</small></article>
            <article><span>Mock tests</span><strong>{data.mockTests.length}</strong><small>session history</small></article>
          </section>

          {data.attempts === 0 && data.mockTests.length === 0 ? (
            <EmptyState title="More practice is needed" description="Practice or submit a mock test to generate real analytics for this session." />
          ) : (
            <div className="analytics-grid">
              <section className="chart-card">
                <header><p className="page-eyebrow">Topic accuracy</p><h2>Performance by topic</h2></header>
                {topicData.length ? (
                  <div className="chart-wrap">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={topicData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="topic" tick={{ fontSize: 11 }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(value) => [`${value}%`, "Accuracy"]} />
                        <Bar dataKey="accuracy" fill="var(--primary)" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : <EmptyState title="No topic data" description="Topic accuracy appears after the tutor has enough evaluated attempts." />}
              </section>

              <section className="chart-card">
                <header><p className="page-eyebrow">Recent attempts</p><h2>Correctness split</h2></header>
                {evaluationData.length ? (
                  <div className="chart-wrap chart-pie">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={evaluationData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={78} paddingAngle={3} />
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pie-legend">{evaluationData.map(item => <span key={item.name}>{item.name}: {item.value}</span>)}</div>
                  </div>
                ) : <EmptyState title="No evaluated attempts" description="Subjective or unverified answers do not create correctness chart segments." />}
              </section>

              <section className="history-card">
                <header><p className="page-eyebrow">Mock test history</p><h2>Recent mock tests</h2></header>
                {data.mockTests.length === 0 ? <EmptyState title="No mock tests" description="Create a mock test to populate this session history." /> : (
                  <div className="mock-history-list">{data.mockTests.map(test => <article key={test.id}><div><strong>{test.title}</strong><span>{test.status}</span></div><div><b>{test.score ?? "—"}</b><small>{test.totalMarks} marks</small></div></article>)}</div>
                )}
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
