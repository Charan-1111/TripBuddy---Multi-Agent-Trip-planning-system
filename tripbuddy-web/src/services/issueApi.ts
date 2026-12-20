import type { GithubIssueRequestPayload } from "../utils/githubIssue";

export interface IssueSubmitResponse {
  success: boolean;
  issueNumber?: number;
  issueUrl?: string;
  fallbackUrl?: string;
  code?: string;
  message: string;
}

export async function fetchIssueServiceStatus(
  signal?: AbortSignal,
): Promise<{ directApiEnabled: boolean }> {
  try {
    const res = await fetch("/api/issues", {
      method: "GET",
      cache: "no-store",
      signal,
    });
    if (!res.ok) return { directApiEnabled: false };
    const data = (await res.json()) as { directApiEnabled?: boolean };
    return { directApiEnabled: Boolean(data.directApiEnabled) };
  } catch {
    return { directApiEnabled: false };
  }
}

export async function submitGithubIssue(
  payload: GithubIssueRequestPayload,
  signal?: AbortSignal,
): Promise<IssueSubmitResponse> {
  try {
    const response = await fetch("/api/issues", {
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
      const json = (await response.json()) as Partial<IssueSubmitResponse>;
      return {
        success: response.ok && Boolean(json.success),
        issueNumber:
          typeof json.issueNumber === "number" ? json.issueNumber : undefined,
        issueUrl: typeof json.issueUrl === "string" ? json.issueUrl : undefined,
        fallbackUrl:
          typeof json.fallbackUrl === "string" ? json.fallbackUrl : undefined,
        code: typeof json.code === "string" ? json.code : undefined,
        message:
          typeof json.message === "string" && json.message.trim()
            ? json.message
            : response.ok
              ? "GitHub issue submitted."
              : "Unable to submit issue right now.",
      };
    }

    return {
      success: false,
      message: "Unexpected response from issue submission service.",
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return {
        success: false,
        code: "ABORTED",
        message: "Issue submission cancelled.",
      };
    }
    return {
      success: false,
      code: "NETWORK_ERROR",
      message:
        "Network error while creating GitHub issue. You can still open the prefilled form on GitHub below.",
    };
  }
}
