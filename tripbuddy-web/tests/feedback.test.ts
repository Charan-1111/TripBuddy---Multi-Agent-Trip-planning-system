import test from "node:test";
import assert from "node:assert/strict";
import {
  FEEDBACK_TARGET_EMAIL,
  formatFeedbackEmail,
  stripHeaderInjection,
  validateFeedbackPayload,
} from "../src/utils/feedback";

test("Feedback validation accepts valid flow feedback and strips header injection", () => {
  const result = validateFeedbackPayload({
    rating: 5,
    category: "Flights & Stays",
    message: "  Separating Flights and Stays into vertical tabs made this much clearer.  ",
    userName: "Aarav\r\nBcc: evil@example.com",
    userEmail: "aarav@example.com",
    context: {
      activeView: "studio",
      studioTab: "bookings",
      planningStatus: "completed",
      destination: "Himachal Pradesh",
      threadId: "user_12345",
    },
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(result.data.rating, 5);
  assert.equal(result.data.category, "Flights & Stays");
  assert.equal(
    result.data.message,
    "Separating Flights and Stays into vertical tabs made this much clearer.",
  );
  assert.equal(result.data.userEmail, "aarav@example.com");
  assert.equal(result.data.userName?.includes("\r"), false);
  assert.equal(result.data.userName?.includes("\n"), false);

  const formatted = formatFeedbackEmail(result.data);
  assert.equal(formatted.subject, "[TripBuddy Feedback] 5/5 - Flights & Stays");
  assert.ok(formatted.text.includes("Himachal Pradesh"));
  assert.ok(
    formatted.mailtoHref.startsWith(
      `mailto:${encodeURIComponent(FEEDBACK_TARGET_EMAIL)}?subject=`,
    ),
  );
});

test("Feedback validation rejects invalid ratings, short messages, and malformed emails", () => {
  const badRating = validateFeedbackPayload({
    rating: 6,
    category: "Overall Flow",
    message: "Nice experience overall!",
  });
  assert.equal(badRating.ok, false);

  const shortMsg = validateFeedbackPayload({
    rating: 4,
    category: "Overall Flow",
    message: "ok",
  });
  assert.equal(shortMsg.ok, false);

  const badEmail = validateFeedbackPayload({
    rating: 4,
    category: "Overall Flow",
    message: "Great UI flow overall.",
    userEmail: "not-an-email",
  });
  assert.equal(badEmail.ok, false);

  assert.equal(
    stripHeaderInjection("Subject\r\nBcc: attacker@evil.test"),
    "Subject Bcc: attacker@evil.test",
  );
});
