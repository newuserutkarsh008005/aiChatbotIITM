"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, CircleAlert, Clock3, FileText } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/data-state";
import { apiErrorMessage } from "@/lib/api/client";
import { getDocumentContent, listCourses, listCourseWeeks, listDocuments } from "@/lib/api/courses";
import type { StudyDocumentSummary } from "@/lib/api/types";

function statusLabel(status: string) {
  if (status === "COMPLETED") return "Completed";
  if (status === "PROCESSING") return "Processing";
  if (status === "FAILED") return "Failed";
  return "Pending";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function textFromContentJson(value: unknown): Array<{ pageNumber: number; text: string }> {
  if (!isRecord(value) || !Array.isArray(value.pages)) return [];
  return value.pages.flatMap((page) => {
    if (!isRecord(page) || typeof page.pageNumber !== "number" || typeof page.text !== "string") return [];
    return [{ pageNumber: page.pageNumber, text: page.text }];
  });
}

export default function CoursesPage() {
  const [courseCode, setCourseCode] = useState("");
  const [weekNumber, setWeekNumber] = useState("");
  const [documentId, setDocumentId] = useState("");

  const coursesQuery = useQuery({ queryKey: ["courses"], queryFn: listCourses });
  const weeksQuery = useQuery({
    queryKey: ["course-weeks", courseCode],
    queryFn: () => listCourseWeeks(courseCode),
    enabled: Boolean(courseCode)
  });
  const documentsQuery = useQuery({ queryKey: ["documents"], queryFn: listDocuments });
  const contentQuery = useQuery({
    queryKey: ["document-content", documentId],
    queryFn: () => getDocumentContent(documentId),
    enabled: Boolean(documentId)
  });

  const selectedCourse = coursesQuery.data?.find(course => course.courseCode === courseCode);
  const filteredDocuments = useMemo(() => {
    const documents = (documentsQuery.data ?? []).filter(document => !courseCode || document.courseCode === courseCode);
    if (!weekNumber) return documents;
    return documents.filter(document => document.weekNumber === Number(weekNumber));
  }, [documentsQuery.data, courseCode, weekNumber]);

  const selectedDocument = filteredDocuments.find(document => document.id === documentId) as StudyDocumentSummary | undefined;
  const contentPages = textFromContentJson(contentQuery.data?.contentJson ?? null);

  return (
    <div className="feature-page">
      <PageHeader
        eyebrow="Study library"
        title="My courses"
        description="Explore uploaded course material, document status and extracted week notes."
      />

      {coursesQuery.isLoading && <LoadingState label="Loading courses" />}
      {coursesQuery.isError && <ErrorState message={apiErrorMessage(coursesQuery.error)} onRetry={() => coursesQuery.refetch()} />}

      {!coursesQuery.isLoading && coursesQuery.data?.length === 0 && (
        <EmptyState title="No courses available" description="Completed or uploaded course documents will appear here when ingestion data is available." />
      )}

      {coursesQuery.data && coursesQuery.data.length > 0 && (
        <div className="course-layout">
          <aside className="course-list" aria-label="Courses">
            {coursesQuery.data.map(course => (
              <button
                type="button"
                key={course.courseCode}
                className={`course-list-button${courseCode === course.courseCode ? " is-active" : ""}`}
                onClick={() => { setCourseCode(course.courseCode); setWeekNumber(""); setDocumentId(""); }}
              >
                <span className="course-code">{course.courseCode}</span>
                <strong>{course.courseName}</strong>
                <small>{course._count._all} documents</small>
              </button>
            ))}
          </aside>

          <section className="course-detail">
            {!courseCode ? (
              <div className="data-empty"><strong>Select a course</strong><p>Choose a course to see available weeks and documents.</p></div>
            ) : (
              <>
                <div className="course-detail-heading">
                  <div>
                    <p className="page-eyebrow">{courseCode}</p>
                    <h2>{selectedCourse?.courseName || courseCode}</h2>
                  </div>
                  {weekNumber && (
                    <Link className="ask-week-button" href={`/chat?course=${encodeURIComponent(courseCode)}&week=${encodeURIComponent(weekNumber)}`}>
                      Ask AI about Week {weekNumber}<ArrowRight />
                    </Link>
                  )}
                </div>

                <div className="week-filter-row">
                  <label>
                    <span>Week</span>
                    <select value={weekNumber} onChange={event => { setWeekNumber(event.target.value); setDocumentId(""); }} disabled={weeksQuery.isLoading}>
                      <option value="">All weeks</option>
                      {(weeksQuery.data ?? []).map(week => week.weekNumber !== null && <option value={week.weekNumber} key={`${week.id}-${week.weekNumber}`}>Week {week.weekNumber}</option>)}
                    </select>
                  </label>
                  {weeksQuery.isError && <small role="status">Week options could not be loaded.</small>}
                </div>

                {documentsQuery.isLoading ? <LoadingState label="Loading documents" /> : filteredDocuments.length === 0 ? (
                  <EmptyState title="No matching documents" description="No notes or documents match this course and week selection." />
                ) : (
                  <div className="document-grid">
                    {filteredDocuments.map(document => (
                      <button
                        type="button"
                        key={document.id}
                        className={`document-card${documentId === document.id ? " is-active" : ""}`}
                        onClick={() => setDocumentId(document.id)}
                      >
                        <div className="document-card-icon"><FileText /></div>
                        <div>
                          <strong>{document.title}</strong>
                          <span>{document.documentType}{document.weekNumber ? ` · Week ${document.weekNumber}` : ""}</span>
                        </div>
                        <span className={`status-badge status-${document.status.toLowerCase()}`}>
                          {document.status === "COMPLETED" ? <CheckCircle2 /> : document.status === "FAILED" ? <CircleAlert /> : <Clock3 />}
                          {statusLabel(document.status)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {selectedDocument && (
                  <section className="document-viewer">
                    <header>
                      <div>
                        <p className="page-eyebrow">Document viewer</p>
                        <h3>{selectedDocument.title}</h3>
                      </div>
                      <span className={`status-badge status-${selectedDocument.status.toLowerCase()}`}>{statusLabel(selectedDocument.status)}</span>
                    </header>
                    {selectedDocument.errorMessage && <p className="document-error">{selectedDocument.errorMessage}</p>}
                    {contentQuery.isLoading && <LoadingState label="Loading extracted content" />}
                    {contentQuery.isError && <ErrorState message={apiErrorMessage(contentQuery.error)} onRetry={() => contentQuery.refetch()} />}
                    {!contentQuery.isLoading && contentPages.length === 0 && <EmptyState title="No extracted page content" description="This document has no readable week JSON content yet, or it is still processing." />}
                    {contentPages.map(page => (
                      <article className="source-page" key={page.pageNumber}>
                        <span>Page {page.pageNumber}</span>
                        <p>{page.text}</p>
                      </article>
                    ))}
                    {contentQuery.data?.contentJson && contentPages.length === 0 && isRecord(contentQuery.data.contentJson) && (
                      <pre className="content-json-fallback">{JSON.stringify(contentQuery.data.contentJson, null, 2)}</pre>
                    )}
                  </section>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
