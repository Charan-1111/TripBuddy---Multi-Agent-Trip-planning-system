import {
  FEEDBACK_TARGET_EMAIL,
  formatFeedbackEmail,
  stripHeaderInjection,
  validateFeedbackPayload,
  type FeedbackRequestPayload,
} from "@/utils/feedback";

const EMAIL_SIMPLE_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getTargetRecipient(): string {
  const configured = stripHeaderInjection(process.env.FEEDBACK_TO_EMAIL ?? "");
  if (configured && EMAIL_SIMPLE_RX.test(configured)) {
    return configured;
  }
  return FEEDBACK_TARGET_EMAIL;
}

function hasDirectFeedbackTransport(): boolean {
  const hasGmail = Boolean(
    process.env.SENDER_EMAIL &&
      process.env.GMAIL_CLIENT_ID &&
      process.env.GMAIL_CLIENT_SECRET &&
      process.env.GMAIL_REFRESH_TOKEN,
  );
  return (
    hasGmail ||
    Boolean(process.env.RESEND_API_KEY) ||
    Boolean(process.env.FEEDBACK_WEBHOOK_URL)
  );
}

export async function GET() {
  return Response.json(
    {
      directEmailEnabled: hasDirectFeedbackTransport(),
      recipient: getTargetRecipient(),
    },
    {
      headers: { "Cache-Control": "no-store" },
    },
  );
}

async function sendViaGmailOAuth({
  to,
  replyTo,
  subject,
  text,
}: {
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const sender = stripHeaderInjection(process.env.SENDER_EMAIL ?? "");
  const clientId = process.env.GMAIL_CLIENT_ID ?? "";
  const clientSecret = process.env.GMAIL_CLIENT_SECRET ?? "";
  const refreshToken = process.env.GMAIL_REFRESH_TOKEN ?? "";

  if (!sender || !clientId || !clientSecret || !refreshToken) {
    return { ok: false, error: "Gmail OAuth credentials missing." };
  }

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }).toString(),
    signal: AbortSignal.timeout(12_000),
  });

  if (!tokenResponse.ok) {
    return { ok: false, error: `Gmail OAuth token error (${tokenResponse.status}).` };
  }

  const tokenData = (await tokenResponse.json()) as { access_token?: string };
  const accessToken = tokenData.access_token;
  if (!accessToken) {
    return { ok: false, error: "Gmail OAuth token response missing access_token." };
  }

  const safeSubject = stripHeaderInjection(subject);
  const encodedSubject = `=?UTF-8?B?${Buffer.from(safeSubject, "utf8").toString("base64")}?=`;
  const normalizedBody = text.replace(/\r?\n/g, "\r\n");

  const headers = [
    `From: TripBuddy Feedback <${sender}>`,
    `To: ${stripHeaderInjection(to)}`,
    ...(replyTo ? [`Reply-To: ${stripHeaderInjection(replyTo)}`] : []),
    `Subject: ${encodedSubject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
  ];

  const mimeMessage = `${headers.join("\r\n")}\r\n\r\n${normalizedBody}`;
  const raw = Buffer.from(mimeMessage, "utf8").toString("base64url");

  const sendResponse = await fetch(
    "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw }),
      signal: AbortSignal.timeout(15_000),
    },
  );

  if (!sendResponse.ok) {
    return { ok: false, error: `Gmail send error (${sendResponse.status}).` };
  }

  return { ok: true };
}

async function sendViaResend({
  to,
  replyTo,
  subject,
  text,
}: {
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const apiKey = process.env.RESEND_API_KEY ?? "";
  if (!apiKey) {
    return { ok: false, error: "Resend API key missing." };
  }

  const fromEmail =
    stripHeaderInjection(
      process.env.RESEND_FROM_EMAIL ??
        process.env.SENDER_EMAIL ??
        "onboarding@resend.dev",
    ) || "onboarding@resend.dev";

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromEmail.includes("<") ? fromEmail : `TripBuddy Feedback <${fromEmail}>`,
      to: [to],
      ...(replyTo ? { reply_to: replyTo } : {}),
      subject,
      text,
    }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    return { ok: false, error: `Resend API error (${response.status}).` };
  }

  return { ok: true };
}

async function sendViaWebhook({
  to,
  subject,
  text,
  feedback,
}: {
  to: string;
  subject: string;
  text: string;
  feedback: FeedbackRequestPayload;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const webhookUrl = (process.env.FEEDBACK_WEBHOOK_URL ?? "").trim();
  if (!webhookUrl) {
    return { ok: false, error: "Feedback webhook URL missing." };
  }

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ to, subject, text, feedback }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    return { ok: false, error: `Feedback webhook error (${response.status}).` };
  }

  return { ok: true };
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json(
      { success: false, message: "Invalid JSON feedback payload." },
      { status: 400 },
    );
  }

  const validated = validateFeedbackPayload(rawBody);
  if (!validated.ok) {
    return Response.json(
      { success: false, message: validated.message },
      { status: 400 },
    );
  }

  const recipient = getTargetRecipient();
  const { subject, text } = formatFeedbackEmail(validated.data, recipient);
  const replyTo = validated.data.userEmail;

  const hasGmail = Boolean(
    process.env.SENDER_EMAIL &&
      process.env.GMAIL_CLIENT_ID &&
      process.env.GMAIL_CLIENT_SECRET &&
      process.env.GMAIL_REFRESH_TOKEN,
  );
  const hasResend = Boolean(process.env.RESEND_API_KEY);
  const hasWebhook = Boolean(process.env.FEEDBACK_WEBHOOK_URL);

  if (!hasGmail && !hasResend && !hasWebhook) {
    return Response.json(
      {
        success: false,
        code: "EMAIL_NOT_CONFIGURED",
        recipient,
        message:
          "Direct server email delivery is not configured yet. Use your email app or copy your feedback below.",
      },
      { status: 503 },
    );
  }

  const errors: string[] = [];

  if (hasGmail) {
    try {
      const res = await sendViaGmailOAuth({ to: recipient, replyTo, subject, text });
      if (res.ok) {
        return Response.json({
          success: true,
          provider: "gmail",
          recipient,
          message: `Thank you! Your feedback has been sent to ${recipient}.`,
        });
      }
      errors.push(res.error);
    } catch {
      errors.push("Gmail delivery request failed.");
    }
  }

  if (hasResend) {
    try {
      const res = await sendViaResend({ to: recipient, replyTo, subject, text });
      if (res.ok) {
        return Response.json({
          success: true,
          provider: "resend",
          recipient,
          message: `Thank you! Your feedback has been sent to ${recipient}.`,
        });
      }
      errors.push(res.error);
    } catch {
      errors.push("Resend delivery request failed.");
    }
  }

  if (hasWebhook) {
    try {
      const res = await sendViaWebhook({
        to: recipient,
        subject,
        text,
        feedback: validated.data,
      });
      if (res.ok) {
        return Response.json({
          success: true,
          provider: "webhook",
          recipient,
          message: `Thank you! Your feedback has been sent to ${recipient}.`,
        });
      }
      errors.push(res.error);
    } catch {
      errors.push("Feedback webhook request failed.");
    }
  }

  console.error("Feedback delivery failed:", errors.join("; "));
  return Response.json(
    {
      success: false,
      code: "DELIVERY_FAILED",
      recipient,
      message:
        "Unable to send feedback email right now. Please try again or use the email app option below.",
    },
    { status: 502 },
  );
}
