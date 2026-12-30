import type { FeedbackRequestPayload } from "../utils/feedback";

export interface FeedbackSubmitResponse {
  success: boolean;
  provider?: string;
  recipient?: string;
  code?: string;
  message: string;
}

export async function fetchFeedbackServiceStatus(
  signal?: AbortSignal,
): Promise<{ directEmailEnabled: boolean }> {
  try {
    const res = await fetch("/api/feedback", {
      method: "GET",
      cache: "no-store",
      signal,
    });
    if (!res.ok) return { directEmailEnabled: false };
    const data = (await res.json()) as { directEmailEnabled?: boolean };
    return { directEmailEnabled: Boolean(data.directEmailEnabled) };
  } catch {
    return { directEmailEnabled: false };
  }
}

export async function submitExperienceFeedback(
  payload: FeedbackRequestPayload,
  signal?: AbortSignal,
): Promise<FeedbackSubmitResponse> {
  try {
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
      signal,
    });

    const contentType = response.headers.get("Content-Type") ?? "";
    if (contentType.includes("application/json")) {
      const json = (await response.json()) as Partial<FeedbackSubmitResponse>;
      return {
        success: response.ok && Boolean(json.success),
        provider: typeof json.provider === "string" ? json.provider : undefined,
        recipient: typeof json.recipient === "string" ? json.recipient : undefined,
        code: typeof json.code === "string" ? json.code : undefined,
        message:
          typeof json.message === "string" && json.message.trim()
            ? json.message
            : response.ok
              ? "Feedback sent. Thank you!"
              : "Unable to send feedback right now.",
      };
    }

    return {
      success: false,
      message: "Unexpected response from feedback service.",
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return { success: false, code: "ABORTED", message: "Feedback submission cancelled." };
    }
    return {
      success: false,
      code: "NETWORK_ERROR",
      message: "Network error while sending feedback. Please check your connection or use your email app.",
    };
  }
}
