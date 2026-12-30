import {
  GITHUB_REPO_SLUG,
  formatGithubIssue,
  validateGithubIssuePayload,
} from "@/utils/githubIssue";

const REPO_SLUG_RX = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

function getRepoSlug(): string {
  const envRepo = (process.env.GITHUB_REPO ?? "").trim();
  if (envRepo && REPO_SLUG_RX.test(envRepo)) {
    return envRepo;
  }
  return GITHUB_REPO_SLUG;
}

function getGithubToken(): string {
  return (
    process.env.GITHUB_TOKEN ??
    process.env.GITHUB_ISSUES_TOKEN ??
    ""
  )
    .trim()
    .replace(/^Bearer\s+/i, "");
}

export async function GET() {
  const repoSlug = getRepoSlug();
  const token = getGithubToken();
  return Response.json(
    {
      directApiEnabled: Boolean(token),
      issuesUrl: `https://github.com/${repoSlug}/issues`,
    },
    {
      headers: { "Cache-Control": "no-store" },
    },
  );
}

async function createGithubIssue({
  repoSlug,
  token,
  title,
  body,
  labels,
}: {
  repoSlug: string;
  token: string;
  title: string;
  body: string;
  labels?: string[];
}): Promise<
  | { ok: true; number: number; htmlUrl: string }
  | { ok: false; status: number; message: string }
> {
  const response = await fetch(
    `https://api.github.com/repos/${repoSlug}/issues`,
    {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
        "User-Agent": "TripBuddy-Web-App",
      },
      body: JSON.stringify({
        title,
        body,
        ...(labels && labels.length > 0 ? { labels } : {}),
      }),
      signal: AbortSignal.timeout(15_000),
    },
  );

  if (response.ok) {
    const data = (await response.json()) as {
      number?: number;
      html_url?: string;
    };
    if (typeof data.number === "number" && typeof data.html_url === "string") {
      return { ok: true, number: data.number, htmlUrl: data.html_url };
    }
    return {
      ok: false,
      status: 502,
      message: "GitHub returned an unexpected response format.",
    };
  }

  let githubDetail = "";
  try {
    const errJson = (await response.json()) as { message?: unknown };
    if (typeof errJson.message === "string" && errJson.message.trim()) {
      githubDetail = errJson.message.trim();
    }
  } catch {
    // Non-JSON error body
  }

  return {
    ok: false,
    status: response.status,
    message: githubDetail
      ? `GitHub API (${response.status}): ${githubDetail}`
      : `GitHub API returned status ${response.status}.`,
  };
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json(
      { success: false, message: "Invalid JSON issue payload." },
      { status: 400 },
    );
  }

  const validated = validateGithubIssuePayload(rawBody);
  if (!validated.ok) {
    return Response.json(
      { success: false, message: validated.message },
      { status: 400 },
    );
  }

  const repoSlug = getRepoSlug();
  const issuesBaseUrl = `https://github.com/${repoSlug}/issues`;
  const formatted = formatGithubIssue(validated.data, issuesBaseUrl);

  const token = getGithubToken();

  if (!token) {
    return Response.json(
      {
        success: false,
        code: "GITHUB_TOKEN_MISSING",
        fallbackUrl: formatted.newIssueUrl,
        message:
          "Direct server-side GitHub submission is not configured yet. Click below to submit with this issue prefilled on GitHub.",
      },
      { status: 503 },
    );
  }

  try {
    let result = await createGithubIssue({
      repoSlug,
      token,
      title: formatted.title,
      body: formatted.body,
      labels: formatted.labels,
    });

    // Retry without labels if token permissions/validation reject the labels field
    if (!result.ok && (result.status === 422 || result.status === 403)) {
      result = await createGithubIssue({
        repoSlug,
        token,
        title: formatted.title,
        body: formatted.body,
      });
    }

    if (result.ok) {
      return Response.json(
        {
          success: true,
          issueNumber: result.number,
          issueUrl: result.htmlUrl,
          message: `Issue #${result.number} created on GitHub.`,
        },
        { status: 201 },
      );
    }

    console.error("GitHub issue creation failed:", result.message);
    const clientMessage =
      result.status === 401
        ? "GitHub rejected the server token (401 Unauthorized). Check that GITHUB_TOKEN in .env.local is valid and not expired."
        : result.status === 403
          ? `GitHub denied permission (${result.message}). Ensure GITHUB_TOKEN covers ${repoSlug} with "Issues: Read and write" access.`
          : "Unable to create the issue directly via GitHub API right now. Use the prefilled GitHub button below or try again.";

    return Response.json(
      {
        success: false,
        code: "GITHUB_API_ERROR",
        fallbackUrl: formatted.newIssueUrl,
        message: clientMessage,
      },
      { status: 502 },
    );
  } catch {
    console.error("GitHub issue creation request failed.");
    return Response.json(
      {
        success: false,
        code: "GITHUB_REQUEST_FAILED",
        fallbackUrl: formatted.newIssueUrl,
        message:
          "Could not reach GitHub right now. You can open the prefilled GitHub issue form below.",
      },
      { status: 502 },
    );
  }
}
