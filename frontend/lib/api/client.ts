import type { ApiEnvelope, ApiFailure, ApiSuccess } from "@/lib/api/types";

const DEFAULT_API_BASE_URL = "http://localhost:5050/api/v1";
const REQUEST_TIMEOUT_MS = 15_000;

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, "");

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor({ status, code, message, details }: { status: number; code: string; message: string; details?: unknown }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function isFailure(value: unknown): value is ApiFailure {
  if (!value || typeof value !== "object") return false;
  const envelope = value as Partial<ApiFailure>;
  return envelope.success === false
    && Boolean(envelope.error)
    && typeof envelope.error?.code === "string"
    && typeof envelope.error?.message === "string";
}

function isSuccess<T>(value: unknown): value is ApiSuccess<T> {
  if (!value || typeof value !== "object") return false;
  const envelope = value as Partial<ApiSuccess<T>>;
  return envelope.success === true && "data" in envelope && typeof envelope.message === "string";
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<ApiSuccess<T>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const headers = new Headers(init.headers);
  if (init.body && !(typeof FormData !== "undefined" && init.body instanceof FormData) && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`, {
      ...init,
      headers,
      signal: init.signal ?? controller.signal,
      cache: init.cache ?? "no-store",
    });
    const payload: unknown = await response.json().catch(() => null);

    if (isFailure(payload)) {
      throw new ApiError({
        status: response.status,
        code: payload.error.code,
        message: payload.error.message,
        details: payload.error.details,
      });
    }

    if (!response.ok) {
      throw new ApiError({
        status: response.status,
        code: "HTTP_ERROR",
        message: `The server returned HTTP ${response.status}.`,
      });
    }

    if (!isSuccess<T>(payload)) {
      throw new ApiError({
        status: response.status,
        code: "INVALID_RESPONSE",
        message: "The server returned an unexpected response format.",
      });
    }

    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError({ status: 0, code: "TIMEOUT", message: "The request timed out. Check your connection and try again." });
    }
    throw new ApiError({
      status: 0,
      code: "NETWORK_ERROR",
      message: "Could not reach the tutor service. Check that the backend is running and try again.",
      details: error,
    });
  } finally {
    clearTimeout(timeout);
  }
}

export function apiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}

export type { ApiEnvelope };
