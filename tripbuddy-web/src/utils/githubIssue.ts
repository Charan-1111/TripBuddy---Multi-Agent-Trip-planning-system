export const GITHUB_REPO_OWNER = "Charan-1111";
export const GITHUB_REPO_NAME = "TripBuddy---Multi-Agent-Trip-planning-system";
export const GITHUB_REPO_SLUG = `${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}`;
export const GITHUB_ISSUES_BASE_URL = `https://github.com/${GITHUB_REPO_SLUG}/issues`;

export const ISSUE_TYPES = [
  { id: "bug", label: "Bug Report", githubLabel: "bug", prefix: "[Bug]" },
  { id: "ux", label: "UX / Flow Issue", githubLabel: "bug", prefix: "[UX]" },
  {
    id: "enhancement",
    label: "Feature Request",
    githubLabel: "enhancement",
    prefix: "[Feature]",
  },
  { id: "question", label: "Question", githubLabel: "question", prefix: "[Question]" },
] as const;

export type IssueTypeId = (typeof ISSUE_TYPES)[number]["id"];

export interface IssueFlowContext {
  activeView?: string;
  studioTab?: string;
  planningStatus?: string;
  destination?: string;
  threadId?: string;
}

export interface GithubIssueRequestPayload {
  issueType: IssueTypeId;
  title: string;
  description: string;
  stepsToReproduce?: string;
  expectedBehavior?: string;
  reporterName?: string;
  reporterContact?: string;
  context?: IssueFlowContext;
}

export interface IssueValidationOk {
  ok: true;
  data: GithubIssueRequestPayload;
}

export interface IssueValidationError {
  ok: false;
  message: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cleanSingleLine(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const cleaned = value.replace(/[\r\n\u0000-\u001F\u007F]+/g, " ").trim().slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : undefined;
}

function cleanMultiline(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : undefined;
}

export function isValidIssueType(value: unknown): value is IssueTypeId {
  return typeof value === "string" && ISSUE_TYPES.some((t) => t.id === value);
}

export function validateGithubIssuePayload(
  raw: unknown,
): IssueValidationOk | IssueValidationError {
  if (!isRecord(raw)) {
    return { ok: false, message: "Invalid GitHub issue payload." };
  }

  if (!isValidIssueType(raw.issueType)) {
    return { ok: false, message: "Select a valid issue type." };
  }

  if (typeof raw.title !== "string") {
    return { ok: false, message: "Enter a short summary title for the issue." };
  }

  const cleanTitle = cleanSingleLine(raw.title, 200) ?? "";
  if (cleanTitle.length < 3) {
    return {
      ok: false,
      message: "Issue title must be at least 3 characters.",
    };
  }

  const cleanDesc = cleanMultiline(raw.description, 5000) ?? "";
  if (cleanDesc.length < 5) {
    return {
      ok: false,
      message: "Please describe the issue in at least 5 characters.",
    };
  }

  const stepsToReproduce = cleanMultiline(raw.stepsToReproduce, 2000);
  const expectedBehavior = cleanMultiline(raw.expectedBehavior, 1500);
  const reporterName = cleanSingleLine(raw.reporterName, 120);
  const reporterContact = cleanSingleLine(raw.reporterContact, 160);

  let context: IssueFlowContext | undefined;
  if (isRecord(raw.context)) {
    const cleaned: IssueFlowContext = {
      activeView: cleanSingleLine(raw.context.activeView, 40),
      studioTab: cleanSingleLine(raw.context.studioTab, 40),
      planningStatus: cleanSingleLine(raw.context.planningStatus, 40),
      destination: cleanSingleLine(raw.context.destination, 100),
      threadId: cleanSingleLine(raw.context.threadId, 80),
    };
    if (Object.values(cleaned).some(Boolean)) {
      context = cleaned;
    }
  }

  return {
    ok: true,
    data: {
      issueType: raw.issueType,
      title: cleanTitle,
      description: cleanDesc,
      ...(stepsToReproduce ? { stepsToReproduce } : {}),
      ...(expectedBehavior ? { expectedBehavior } : {}),
      ...(reporterName ? { reporterName } : {}),
      ...(reporterContact ? { reporterContact } : {}),
      ...(context ? { context } : {}),
    },
  };
}

export function formatGithubIssue(
  payload: GithubIssueRequestPayload,
  issuesBaseUrl: string = GITHUB_ISSUES_BASE_URL,
): {
  title: string;
  body: string;
  labels: string[];
  newIssueUrl: string;
} {
  const meta = ISSUE_TYPES.find((t) => t.id === payload.issueType) ?? ISSUE_TYPES[0];
  const hasPrefix = /^\[[^\]]+\]/.test(payload.title);
  const formattedTitle = hasPrefix
    ? payload.title
    : `${meta.prefix} ${payload.title}`;

  const sections: string[] = [
    `### ${meta.label}`,
    payload.description,
  ];

  if (payload.stepsToReproduce) {
    sections.push("", "### Steps to Reproduce", payload.stepsToReproduce);
  }

  if (payload.expectedBehavior) {
    sections.push("", "### Expected Behavior", payload.expectedBehavior);
  }

  if (payload.context) {
    const ctxLines: string[] = ["", "### App Flow Context"];
    if (payload.context.activeView) ctxLines.push(`- **View:** ${payload.context.activeView}`);
    if (payload.context.studioTab) ctxLines.push(`- **Studio Tab:** ${payload.context.studioTab}`);
    if (payload.context.planningStatus) {
      ctxLines.push(`- **Planning Status:** ${payload.context.planningStatus}`);
    }
    if (payload.context.destination) {
      ctxLines.push(`- **Destination:** ${payload.context.destination}`);
    }
    if (payload.context.threadId) {
      ctxLines.push(`- **Thread ID:** \`${payload.context.threadId}\``);
    }
    sections.push(...ctxLines);
  }

  if (payload.reporterName || payload.reporterContact) {
    sections.push("", "### Reported By");
    if (payload.reporterName) sections.push(`- **Name:** ${payload.reporterName}`);
    if (payload.reporterContact) sections.push(`- **Contact:** ${payload.reporterContact}`);
  }

  sections.push("", "---", "_Submitted directly via TripBuddy Web UI_");

  const body = sections.join("\n");
  const labels = [meta.githubLabel];

  const truncatedBody = body.length > 3500 ? `${body.slice(0, 3500)}\n\n...` : body;
  const base = issuesBaseUrl.replace(/\/+$/, "");
  const newIssueUrl = `${base}/new?title=${encodeURIComponent(formattedTitle)}&body=${encodeURIComponent(truncatedBody)}&labels=${encodeURIComponent(labels.join(","))}`;

  return {
    title: formattedTitle,
    body,
    labels,
    newIssueUrl,
  };
}
