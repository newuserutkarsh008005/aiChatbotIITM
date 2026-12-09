export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiFailure {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiEnvelope<T> = ApiSuccess<T> | ApiFailure;

export type MessageRole = "USER" | "ASSISTANT";
export type DocumentStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
export type DocumentType = "NOTES" | "PYQ" | "QUIZ" | "END_TERM";
export type QuestionType = "MCQ" | "MSQ" | "NAT" | "SUBJECTIVE" | "UNKNOWN";
export type AnswerSource = "OFFICIAL" | "AI_GENERATED" | "UNVERIFIED";
export type MockTestStatus = "IN_PROGRESS" | "SUBMITTED" | "EXPIRED";

export interface CourseSummary {
  courseCode: string;
  courseName: string;
  _count: { _all: number };
}

export interface CourseWeekDocument {
  id: string;
  title: string;
  weekNumber: number | null;
  pageCount: number | null;
  chunkCount: number;
}

export interface StudyDocumentSummary {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  courseCode: string;
  courseName: string;
  weekNumber: number | null;
  documentType: DocumentType;
  examType: string | null;
  examDate: string | null;
  totalMarks: number | null;
  durationMinutes: number | null;
  status: DocumentStatus;
  pageCount: number | null;
  chunkCount: number;
  contentJson: JsonValue | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  processedAt: string | null;
}

export interface WeekContentPage {
  pageNumber: number;
  text: string;
}

export interface WeekContentJson {
  schemaVersion: string;
  course: { code: string; name: string };
  weekNumber: number | null;
  source: { documentId: string; fileName: string; title: string; mimeType: string };
  extraction: { method: string; pageCount: number; generatedAt: string; notes: string };
  pages: WeekContentPage[];
}

export interface DocumentContent {
  id: string;
  title: string;
  courseCode: string;
  weekNumber: number | null;
  contentJson: WeekContentJson | JsonValue | null;
  status: DocumentStatus;
}

export interface TutorSource {
  documentTitle: string;
  courseCode: string;
  weekNumber: number | null;
  pageStart: number;
  pageEnd: number;
  similarity: number;
}

export interface MermaidVisual {
  type: "diagram";
  format: "mermaid";
  title: string;
  code: string;
}

export interface ImageVisual {
  type: "image";
  format: string;
  title: string;
  url: string;
  alt: string;
  caption: string;
}

export type TutorVisual = MermaidVisual | ImageVisual;

export interface TutorChatRequest {
  sessionId: string;
  message: string;
  courseCode?: string;
  weekNumber?: number;
  mode?: "LEARN" | "QUICK_REVISION" | "PYQ" | "DOUBT";
}

export interface TutorChatResponse {
  sessionId: string;
  answer: string;
  provider: string;
  visuals: TutorVisual[];
  sources: TutorSource[];
}

export interface ConversationMessage {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  provider: string | null;
  visuals: JsonValue | null;
  createdAt: string;
}

export interface ConversationHistory {
  id: string;
  sessionId: string;
  courseCode: string | null;
  createdAt: string;
  updatedAt: string;
  messages: ConversationMessage[];
}

export interface QuestionOption {
  label: string;
  text: string;
}

export interface StudyQuestion {
  id: string;
  questionNumber: number;
  sourceQuestionNumber: string | null;
  questionText: string;
  questionType: QuestionType;
  marks: number | null;
  options: QuestionOption[] | null;
  officialAnswer: JsonValue | null;
  answerSource: AnswerSource;
  aiSuggestedAnswer: JsonValue | null;
  aiExplanation?: string | null;
  topic: string | null;
  difficulty: string | null;
  pageNumber: number | null;
  needsReview: boolean;
  extractionStatus: string;
  document: Pick<StudyDocumentSummary, "id" | "title" | "courseCode" | "courseName" | "documentType" | "examType" | "examDate">;
}

export interface QuestionExplanation {
  explanation: string;
  suggestedAnswer: JsonValue | null;
  answerSource: AnswerSource;
  needsReview: boolean;
  sources: Array<{
    title: string;
    pageStart: number;
    pageEnd: number;
    similarity: number;
  }>;
}

export interface QuestionDetail extends StudyQuestion {
  explanation: QuestionExplanation;
}

export interface QuestionListResponse {
  questions: StudyQuestion[];
  pagination: { page: number; limit: number; total: number };
}

export interface PyqDocument {
  id: string;
  title: string;
  courseCode: string;
  courseName: string;
  documentType: Exclude<DocumentType, "NOTES">;
  examType: string | null;
  examDate: string | null;
  totalMarks: number | null;
  durationMinutes: number | null;
  pageCount: number | null;
  createdAt: string;
  _count: { questions: number };
}

export interface TopicSummary {
  topic: string | null;
  questionCount: number;
}

export interface PreparationAnalysis {
  courseCode: string | null;
  questionCount: number;
  topicCounts: Array<{ topic: string; questionCount: number; papersWithTopic: number }>;
  examYearDistribution: Array<{ examType: string; year: string; questionCount: number }>;
  recommendedTopics: Array<{ topic: string; questionCount: number; papersWithTopic: number; reason: string }>;
  papers: Array<Pick<PyqDocument, "id" | "title" | "examType" | "examDate" | "totalMarks" | "durationMinutes">>;
  reviewQuestionCount: number;
  recommendationBasis: string;
}

export interface PracticeSelectionRequest {
  sessionId: string;
  courseCode?: string;
  documentId?: string;
  documentType?: Exclude<DocumentType, "NOTES">;
  topic?: string;
  difficulty?: string;
  questionType?: QuestionType;
  limit?: number;
}

export interface PracticeSubmissionRequest {
  sessionId: string;
  questionId: string;
  answer: JsonValue;
  timeTakenSeconds?: number;
}

export interface PracticeSubmissionResponse {
  question: StudyQuestion;
  correctness: boolean | null;
  evaluation: "CORRECT" | "INCORRECT" | "UNVERIFIED";
  explanation: QuestionExplanation;
}

export interface MockTestRecord {
  id: string;
  sessionId: string;
  courseCode: string;
  title: string;
  totalMarks: number;
  durationMinutes: number;
  startedAt: string;
  submittedAt: string | null;
  score: number | null;
  status: MockTestStatus;
}

export interface MockTestStartQuestion {
  order: number;
  marksPossible: number | null;
  question: StudyQuestion;
}

export interface MockTestStartResponse extends MockTestRecord {
  questions: MockTestStartQuestion[];
}

export interface MockTestDetailQuestion {
  id: string;
  mockTestId: string;
  questionId: string;
  order: number;
  marksPossible: number | null;
  selectedAnswer: JsonValue | null;
  marksAwarded: number | null;
  question: StudyQuestion;
}

export interface MockTestDetailResponse extends MockTestRecord {
  questions: MockTestDetailQuestion[];
}

export interface MockTestSubmitResponse {
  mock: MockTestDetailResponse;
  alreadySubmitted: boolean;
  expired?: boolean;
}

export interface AnalyticsResponse {
  sessionId: string;
  attempts: number;
  evaluatedAttempts: number;
  accuracy: number | null;
  topics: Array<{ topic: string; attempts: number; evaluated: number; correct: number; accuracy: number | null }>;
  mockTests: MockTestRecord[];
  recentAttempts: Array<{
    questionId: string;
    correctness: boolean | null;
    createdAt: string;
    topic: string | null;
  }>;
}
