import { apiRequest } from "@/lib/api/client";
import type { JsonValue, StudyDocumentSummary } from "@/lib/api/types";

export interface AdminSubject {
  code: string;
  name: string;
}

export interface AdminLevel {
  code: string;
  name: string;
  subjects: AdminSubject[];
}

export interface AdminProgram {
  code: string;
  name: string;
  levels: AdminLevel[];
}

export interface AdminContentCategory {
  code: string;
  label: string;
  documentType: "NOTES" | "QUIZ" | "END_TERM";
}

export interface AdminCatalog {
  programs: AdminProgram[];
  contentCategories: AdminContentCategory[];
}

export interface AdminMetadata {
  program: string;
  academicLevel: string;
  subjectCode: string;
  contentCategory: string;
  originalFilename?: string;
  weekNumber?: number;
}

export interface AdminValidationResult {
  valid: boolean;
  category: string;
  recordCount: number;
  warnings: Array<{ path: string; message: string }>;
  subject: AdminSubject;
}

export interface AdminUploadRecord {
  id: string;
  title: string;
  fileName: string;
  courseCode: string;
  courseName: string;
  weekNumber: number | null;
  documentType: "NOTES" | "QUIZ" | "END_TERM";
  examType: string | null;
  examDate: string | null;
  totalMarks: number | null;
  durationMinutes: number | null;
  program: string | null;
  academicLevel: string | null;
  contentCategory: string | null;
  sourceFormat: string | null;
  originalFilename: string | null;
  uploadedBy: string | null;
  contentRecordCount: number | null;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  errorMessage: string | null;
  chunkCount: number;
  createdAt: string;
  processingStartedAt: string | null;
  processedAt: string | null;
}

export interface AdminUploadDetail extends AdminUploadRecord {
  contentJson: JsonValue | null;
  originalContent: JsonValue | null;
}

function adminHeaders(adminKey: string): HeadersInit {
  return { "x-ingestion-key": adminKey };
}

export async function uploadAdminNotesPdf(
  adminKey: string,
  file: File,
  metadata: { courseCode: string; courseName: string; weekNumber: number; title?: string }
): Promise<StudyDocumentSummary> {
  const body = new FormData();
  body.append("file", file);
  body.append("courseCode", metadata.courseCode);
  body.append("courseName", metadata.courseName);
  body.append("documentType", "NOTES");
  body.append("weekNumber", String(metadata.weekNumber));
  if (metadata.title) body.append("title", metadata.title);

  const response = await apiRequest<{ document: StudyDocumentSummary }>("/documents/upload", {
    method: "POST",
    headers: adminHeaders(adminKey),
    body,
  });
  return response.data.document;
}

export async function processAdminNotesPdf(adminKey: string, documentId: string): Promise<void> {
  await apiRequest<unknown>(`/documents/${encodeURIComponent(documentId)}/process`, {
    method: "POST",
    headers: adminHeaders(adminKey),
  });
}

export async function getAdminCatalog(adminKey: string): Promise<AdminCatalog> {
  const response = await apiRequest<AdminCatalog>("/admin/catalog", { headers: adminHeaders(adminKey) });
  return response.data;
}

export async function validateAdminContent(adminKey: string, metadata: AdminMetadata, content: JsonValue, originalFilename?: string): Promise<AdminValidationResult> {
  const response = await apiRequest<AdminValidationResult>("/admin/content/validate", {
    method: "POST",
    headers: adminHeaders(adminKey),
    body: JSON.stringify({ metadata, content, ...(originalFilename ? { originalFilename } : {}) }),
  });
  return response.data;
}

export async function uploadAdminContent(adminKey: string, metadata: AdminMetadata, content: JsonValue, originalFilename?: string): Promise<AdminUploadRecord> {
  const response = await apiRequest<AdminUploadRecord>("/admin/content", {
    method: "POST",
    headers: adminHeaders(adminKey),
    body: JSON.stringify({ metadata, content, ...(originalFilename ? { originalFilename } : {}) }),
  });
  return response.data;
}

export async function listAdminUploads(adminKey: string): Promise<AdminUploadRecord[]> {
  const response = await apiRequest<AdminUploadRecord[]>("/admin/content", { headers: adminHeaders(adminKey) });
  return response.data;
}

export async function getAdminUpload(adminKey: string, id: string): Promise<AdminUploadDetail> {
  const response = await apiRequest<AdminUploadDetail>(`/admin/content/${encodeURIComponent(id)}`, { headers: adminHeaders(adminKey) });
  return response.data;
}

export async function retryAdminUpload(adminKey: string, id: string): Promise<AdminUploadRecord> {
  const response = await apiRequest<AdminUploadRecord>(`/admin/content/${encodeURIComponent(id)}/process`, {
    method: "POST",
    headers: adminHeaders(adminKey),
  });
  return response.data;
}
