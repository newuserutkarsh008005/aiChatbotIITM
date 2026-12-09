import { apiRequest } from "@/lib/api/client";
import type {
  ConversationHistory,
  CourseSummary,
  CourseWeekDocument,
  TutorChatRequest,
  TutorChatResponse,
} from "@/lib/api/types";

export async function listCourses(): Promise<CourseSummary[]> {
  const response = await apiRequest<CourseSummary[]>("/knowledge/courses");
  return response.data;
}

export async function listCourseWeeks(courseCode: string): Promise<CourseWeekDocument[]> {
  const response = await apiRequest<CourseWeekDocument[]>(`/knowledge/courses/${encodeURIComponent(courseCode)}/weeks`);
  return response.data;
}

export async function getConversationHistory(sessionId: string): Promise<ConversationHistory> {
  const response = await apiRequest<ConversationHistory>(`/tutor/sessions/${encodeURIComponent(sessionId)}`);
  return response.data;
}

export async function sendTutorMessage(input: TutorChatRequest): Promise<TutorChatResponse> {
  const response = await apiRequest<TutorChatResponse>("/tutor/chat", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.data;
}
