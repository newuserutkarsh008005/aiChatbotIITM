import { apiRequest } from "@/lib/api/client";
import type { AnalyticsResponse } from "@/lib/api/types";

export async function getAnalytics(sessionId: string, courseCode?: string): Promise<AnalyticsResponse> {
  const query = courseCode ? `?courseCode=${encodeURIComponent(courseCode)}` : "";
  const response = await apiRequest<AnalyticsResponse>(`/pyq/analytics/${encodeURIComponent(sessionId)}${query}`);
  return response.data;
}
