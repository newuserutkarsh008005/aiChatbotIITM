import { apiRequest } from "@/lib/api/client";
import type {
  MockTestDetailResponse,
  MockTestStartResponse,
  MockTestSubmitResponse,
} from "@/lib/api/types";

export interface StartMockInput {
  sessionId: string;
  courseCode: string;
  documentId?: string;
  title?: string;
  topic?: string;
  difficulty?: string;
  documentType?: "PYQ" | "QUIZ" | "END_TERM";
  questionCount?: number;
  totalMarks?: number;
  durationMinutes: number;
}

export async function startMockTest(input: StartMockInput): Promise<MockTestStartResponse> {
  const response = await apiRequest<MockTestStartResponse>("/pyq/mock/start", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function submitMockTest(mockTestId: string, sessionId: string, answers: Array<{ questionId: string; answer: unknown }>): Promise<MockTestSubmitResponse> {
  const response = await apiRequest<MockTestSubmitResponse>("/pyq/mock/submit", {
    method: "POST",
    body: JSON.stringify({ mockTestId, sessionId, answers }),
  });
  return response.data;
}

export async function getMockTest(mockTestId: string, sessionId: string): Promise<MockTestDetailResponse> {
  const response = await apiRequest<MockTestDetailResponse>(`/pyq/mock/${encodeURIComponent(mockTestId)}?sessionId=${encodeURIComponent(sessionId)}`);
  return response.data;
}
