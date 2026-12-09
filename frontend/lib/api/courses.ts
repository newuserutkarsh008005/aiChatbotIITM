import { apiRequest } from "@/lib/api/client";
import type {
  CourseSummary,
  CourseWeekDocument,
  DocumentContent,
  StudyDocumentSummary,
} from "@/lib/api/types";

export async function listCourses(): Promise<CourseSummary[]> {
  const response = await apiRequest<CourseSummary[]>("/knowledge/courses");
  return response.data;
}

export async function listCourseWeeks(courseCode: string): Promise<CourseWeekDocument[]> {
  const response = await apiRequest<CourseWeekDocument[]>(`/knowledge/courses/${encodeURIComponent(courseCode)}/weeks`);
  return response.data;
}

export async function listDocuments(): Promise<StudyDocumentSummary[]> {
  const response = await apiRequest<StudyDocumentSummary[]>("/documents");
  return response.data;
}

export async function getDocument(documentId: string): Promise<StudyDocumentSummary> {
  const response = await apiRequest<StudyDocumentSummary>(`/documents/${encodeURIComponent(documentId)}`);
  return response.data;
}

export async function getDocumentContent(documentId: string): Promise<DocumentContent> {
  const response = await apiRequest<DocumentContent>(`/documents/${encodeURIComponent(documentId)}/content`);
  return response.data;
}
