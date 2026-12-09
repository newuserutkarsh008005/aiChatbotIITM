import { apiRequest } from "@/lib/api/client";
import type {
  PracticeSelectionRequest,
  PracticeSubmissionRequest,
  PracticeSubmissionResponse,
  QuestionListResponse,
} from "@/lib/api/types";

export async function selectPracticeQuestions(input: PracticeSelectionRequest): Promise<QuestionListResponse> {
  const response = await apiRequest<QuestionListResponse>("/pyq/practice", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function submitPracticeAnswer(input: PracticeSubmissionRequest): Promise<PracticeSubmissionResponse> {
  const response = await apiRequest<PracticeSubmissionResponse>("/pyq/practice", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.data;
}
