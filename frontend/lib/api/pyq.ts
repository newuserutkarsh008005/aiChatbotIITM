import { apiRequest } from "@/lib/api/client";
import type {
  PreparationAnalysis,
  PyqDocument,
  QuestionDetail,
  QuestionListResponse,
  StudyQuestion,
  TopicSummary,
} from "@/lib/api/types";

export interface PyqFilters {
  courseCode?: string;
  documentId?: string;
  documentType?: "PYQ" | "QUIZ" | "END_TERM";
  examType?: string;
  topic?: string;
  difficulty?: string;
  questionType?: string;
  page?: number;
  limit?: number;
}

function queryString(filters: PyqFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

export async function listPyqDocuments(filters: Pick<PyqFilters, "courseCode" | "examType"> = {}): Promise<PyqDocument[]> {
  const response = await apiRequest<PyqDocument[]>(`/pyq/documents${queryString(filters)}`);
  return response.data;
}

export async function listPyqQuestions(filters: PyqFilters = {}): Promise<QuestionListResponse> {
  const response = await apiRequest<QuestionListResponse>(`/pyq/questions${queryString(filters)}`);
  return response.data;
}

export async function getPyqQuestion(questionId: string): Promise<QuestionDetail> {
  const response = await apiRequest<QuestionDetail>(`/pyq/questions/${encodeURIComponent(questionId)}`);
  return response.data;
}

export async function listPyqTopics(filters: Pick<PyqFilters, "courseCode" | "documentId" | "documentType"> = {}): Promise<TopicSummary[]> {
  const response = await apiRequest<TopicSummary[]>(`/pyq/topics${queryString(filters)}`);
  return response.data;
}

export async function preparePyq(filters: Pick<PyqFilters, "courseCode" | "documentId" | "documentType"> = {}): Promise<PreparationAnalysis> {
  const response = await apiRequest<PreparationAnalysis>("/pyq/prepare", {
    method: "POST",
    body: JSON.stringify(filters),
  });
  return response.data;
}

export type { StudyQuestion };
