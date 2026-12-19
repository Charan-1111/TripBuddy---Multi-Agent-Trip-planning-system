export const FEEDBACK_TARGET_EMAIL = "charanavvaru11@gmail.com";

export const FEEDBACK_CATEGORIES = [
  "Overall Flow",
  "AI Chat & Clarification",
  "Itinerary & Map",
  "Flights & Stays",
  "Collaborate & Split",
  "Bug / Issue",
  "Feature Idea",
] as const;

export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];

export interface FeedbackFlowContext {
  activeView?: string;
  studioTab?: string;
  planningStatus?: string;
  destination?: string;
  threadId?: string;
}

export interface FeedbackRequestPayload {
  rating: number;
  category: FeedbackCategory;
  message: string;
  userName?: string;
  userEmail?: string;
  context?: FeedbackFlowContext;
}

export interface FeedbackValidationResult {
  ok: true;
  data: FeedbackRequestPayload;
}

export interface FeedbackValidationError {
  ok: false;
  message: string;
}

const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function stripHeaderInjection(value: string): string {
  return value.replace(/[\r\n\u0000-\u001F\u007F]+/g, " ").trim();
}

function cleanOptionalText(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const cleaned = stripHeaderInjection(value).slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : undefined;
}

export function isFeedbackCategory(value: unknown): value is FeedbackCategory {
  return (
    typeof value === "string" &&
    (FEEDBACK_CATEGORIES as readonly string[]).includes(value)
  );
}

export function validateFeedbackPayload(
  raw: unknown,
): FeedbackValidationResult | FeedbackValidationError {
  if (!isRecord(raw)) {
    return { ok: false, message: "Invalid feedback payload." };
  }

  const rating = raw.rating;
  if (
    typeof rating !== "number" ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5
  ) {
    return {
      ok: false,
      message: "Select an experience rating between 1 and 5.",
    };
  }

  if (!isFeedbackCategory(raw.category)) {
    return { ok: false, message: "Choose a valid feedback category." };
  }

  if (typeof raw.message !== "string") {
    return { ok: false, message: "Please share a few words about your experience." };
  }

  const trimmedMessage = raw.message.trim();
  if (trimmedMessage.length < 5) {
    return {
      ok: false,
      message: "Feedback must be at least 5 characters.",
    };
  }
  if (trimmedMessage.length > 3000) {
    return {
      ok: false,
      message: "Feedback cannot exceed 3,000 characters.",
    };
  }

  const userName = cleanOptionalText(raw.userName, 120);
  const rawEmail =
    typeof raw.userEmail === "string" ? stripHeaderInjection(raw.userEmail) : "";
  let userEmail: string | undefined;
  if (rawEmail.length > 0) {
    if (rawEmail.length > 254 || !EMAIL_RX.test(rawEmail)) {
      return {
        ok: false,
        message: "Enter a valid email address or leave it blank.",
      };
    }
    userEmail = rawEmail;
  }

  let context: FeedbackFlowContext | undefined;
  if (isRecord(raw.context)) {
    const cleanedContext: FeedbackFlowContext = {
      activeView: cleanOptionalText(raw.context.activeView, 40),
      studioTab: cleanOptionalText(raw.context.studioTab, 40),
      planningStatus: cleanOptionalText(raw.context.planningStatus, 40),
      destination: cleanOptionalText(raw.context.destination, 100),
      threadId: cleanOptionalText(raw.context.threadId, 80),
    };
    if (Object.values(cleanedContext).some(Boolean)) {
      context = cleanedContext;
    }
  }

  return {
    ok: true,
    data: {
      rating,
      category: raw.category,
      message: trimmedMessage,
      ...(userName ? { userName } : {}),
      ...(userEmail ? { userEmail } : {}),
      ...(context ? { context } : {}),
    },
  };
}

export function formatFeedbackEmail(
  payload: FeedbackRequestPayload,
  recipientEmail: string = FEEDBACK_TARGET_EMAIL,
): { subject: string; text: string; mailtoHref: string } {
  const safeCategory = stripHeaderInjection(payload.category);
  const subject = `[TripBuddy Feedback] ${payload.rating}/5 - ${safeCategory}`;

  const lines: string[] = [
    "TripBuddy Experience Feedback",
    "=============================",
    `Rating: ${payload.rating} / 5`,
    `Area: ${safeCategory}`,
    `Submitted At: ${new Date().toISOString()}`,
  ];

  if (payload.userName || payload.userEmail) {
    lines.push("");
    lines.push("Traveler Details");
    lines.push("----------------");
    if (payload.userName) lines.push(`Name: ${payload.userName}`);
    if (payload.userEmail) lines.push(`Email: ${payload.userEmail}`);
  }

  if (payload.context) {
    lines.push("");
    lines.push("Flow Context");
    lines.push("------------");
    if (payload.context.activeView) lines.push(`View: ${payload.context.activeView}`);
    if (payload.context.studioTab) lines.push(`Studio Tab: ${payload.context.studioTab}`);
    if (payload.context.planningStatus) {
      lines.push(`Planning Status: ${payload.context.planningStatus}`);
    }
    if (payload.context.destination) {
      lines.push(`Destination: ${payload.context.destination}`);
    }
    if (payload.context.threadId) {
      lines.push(`Thread ID: ${payload.context.threadId}`);
    }
  }

  lines.push("");
  lines.push("Feedback");
  lines.push("--------");
  lines.push(payload.message);

  const text = lines.join("\n");
  const cleanRecipient = stripHeaderInjection(recipientEmail) || FEEDBACK_TARGET_EMAIL;
  const mailtoHref = `mailto:${encodeURIComponent(cleanRecipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;

  return { subject, text, mailtoHref };
}
