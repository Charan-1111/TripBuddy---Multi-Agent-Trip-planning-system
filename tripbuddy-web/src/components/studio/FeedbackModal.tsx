"use client";

import { useEffect, useRef, useState } from "react";
import {
  fetchFeedbackServiceStatus,
  submitExperienceFeedback,
} from "../../services/feedbackApi";
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_TARGET_EMAIL,
  formatFeedbackEmail,
  validateFeedbackPayload,
  type FeedbackCategory,
  type FeedbackFlowContext,
} from "../../utils/feedback";
import { CheckIcon, CloseIcon, FeedbackIcon, IssueBugIcon } from "./Artwork";
import { ReportIssueForm } from "./ReportIssueForm";

export type SupportModalMode = "feedback" | "issue";

const RATING_LABELS: Record<number, string> = {
  1: "Needs work",
  2: "Rough",
  3: "Okay",
  4: "Good",
  5: "Loved it",
};

interface FeedbackModalProps {
  initialMode?: SupportModalMode;
  initialCategory: FeedbackCategory;
  defaultName?: string;
  defaultEmail?: string;
  flowContext: FeedbackFlowContext;
  onClose: () => void;
  onSuccessToast: (message: string) => void;
  onCopyFallbackText: (text: string) => void;
}

export function FeedbackModal({
  initialMode = "feedback",
  initialCategory,
  defaultName = "",
  defaultEmail = "",
  flowContext,
  onClose,
  onSuccessToast,
  onCopyFallbackText,
}: FeedbackModalProps) {
  const [mode, setMode] = useState<SupportModalMode>(initialMode);
  const [rating, setRating] = useState<number>(5);
  const [category, setCategory] = useState<FeedbackCategory>(initialCategory);
  const [message, setMessage] = useState("");
  const [userName, setUserName] = useState(defaultName);
  const [userEmail, setUserEmail] = useState(defaultEmail);
  const [includeContext, setIncludeContext] = useState(true);
  const [directEmailEnabled, setDirectEmailEnabled] = useState<boolean | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showFallbackActions, setShowFallbackActions] = useState(false);
  const [sentRecipient, setSentRecipient] = useState<string | null>(null);
  const [openedMailto, setOpenedMailto] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchFeedbackServiceStatus(controller.signal).then((status) => {
      if (!controller.signal.aborted) {
        setDirectEmailEnabled(status.directEmailEnabled);
      }
    });
    return () => {
      controller.abort();
      abortRef.current?.abort();
    };
  }, []);

  const draftPayload = {
    rating,
    category,
    message: message.trim() || "(No feedback text yet)",
    ...(userName.trim() ? { userName: userName.trim() } : {}),
    ...(userEmail.trim() ? { userEmail: userEmail.trim() } : {}),
    ...(includeContext ? { context: flowContext } : {}),
  };
  const fallbackMail = formatFeedbackEmail(draftPayload, FEEDBACK_TARGET_EMAIL);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const payloadCandidate = {
      rating,
      category,
      message,
      ...(userName.trim() ? { userName: userName.trim() } : {}),
      ...(userEmail.trim() ? { userEmail: userEmail.trim() } : {}),
      ...(includeContext ? { context: flowContext } : {}),
    };

    const validated = validateFeedbackPayload(payloadCandidate);
    if (!validated.ok) {
      setErrorMsg(validated.message);
      setShowFallbackActions(false);
      return;
    }

    const formatted = formatFeedbackEmail(
      validated.data,
      FEEDBACK_TARGET_EMAIL,
    );

    // When server mail transport isn't configured yet, open prefilled mailto directly
    if (directEmailEnabled === false) {
      setErrorMsg(null);
      setShowFallbackActions(false);
      window.location.href = formatted.mailtoHref;
      setOpenedMailto(formatted.mailtoHref);
      onSuccessToast(`Prepared feedback email to ${FEEDBACK_TARGET_EMAIL}`);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setSubmitting(true);
    setErrorMsg(null);
    setShowFallbackActions(false);

    const res = await submitExperienceFeedback(validated.data, controller.signal);
    if (controller.signal.aborted) {
      setSubmitting(false);
      return;
    }

    setSubmitting(false);
    if (res.success) {
      const target = res.recipient || FEEDBACK_TARGET_EMAIL;
      setSentRecipient(target);
      onSuccessToast(`Feedback delivered to ${target}`);
      return;
    }

    setErrorMsg(res.message);
    setShowFallbackActions(true);
  }

  return (
    <div
      className="tb-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={
        mode === "issue" ? "Report GitHub Issue" : "Send Experience Feedback"
      }
      onClick={onClose}
    >
      <div
        className="card-tactile tb-modal-shell"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tb-modal-head space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-accent-soft flex items-center justify-center shrink-0">
                {mode === "issue" ? (
                  <IssueBugIcon className="w-4 h-4" />
                ) : (
                  <FeedbackIcon className="w-4 h-4" />
                )}
              </span>
              <div>
                <h3 className="font-serif-display font-bold text-xl text-primary m-0">
                  {mode === "issue"
                    ? "Report Issue on GitHub"
                    : "Share Experience Feedback"}
                </h3>
                <p className="text-11 text-muted m-0">
                  {mode === "issue" ? (
                    <>
                      Submits to{" "}
                      <span className="font-mono-num text-primary font-semibold">
                        Charan-1111/TripBuddy/issues
                      </span>
                    </>
                  ) : (
                    <>
                      Delivered to{" "}
                      <span className="font-mono-num text-primary font-semibold">
                        {FEEDBACK_TARGET_EMAIL}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-transparent border-0 text-muted hover:text-primary"
              aria-label="Close modal"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>

          <div
            className="tb-mode-grid"
            role="tablist"
            aria-label="Feedback or GitHub Issue"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "feedback"}
              onClick={() => setMode("feedback")}
              className={`tb-mode-btn flex items-center justify-center gap-1.5 py-2 text-xs ${
                mode === "feedback" ? "is-active" : ""
              }`}
            >
              <FeedbackIcon className="w-3.5 h-3.5" />
              <span>Experience Email</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "issue"}
              onClick={() => setMode("issue")}
              className={`tb-mode-btn flex items-center justify-center gap-1.5 py-2 text-xs ${
                mode === "issue" ? "is-active" : ""
              }`}
            >
              <IssueBugIcon className="w-3.5 h-3.5" />
              <span>GitHub Issue</span>
            </button>
          </div>
        </div>

        <div className="tb-modal-body">
          {mode === "issue" ? (
            <ReportIssueForm
              defaultName={defaultName}
              defaultEmail={defaultEmail}
              flowContext={flowContext}
              onClose={onClose}
              onSuccessToast={onSuccessToast}
              onCopyFallbackText={onCopyFallbackText}
            />
          ) : sentRecipient ? (
            <div className="py-5 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-teal-soft mx-auto flex items-center justify-center">
                <CheckIcon className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="font-serif-display font-bold text-lg text-primary m-0">
                  Feedback Sent — Thank You!
                </h4>
                <p className="text-xs sm:text-sm text-secondary m-0">
                  Your experience notes were delivered to{" "}
                  <strong className="font-mono-num text-primary">
                    {sentRecipient}
                  </strong>
                  .
                </p>
              </div>
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-primary px-6 py-2.5 rounded-xl text-xs"
                >
                  Back to TripBuddy
                </button>
              </div>
            </div>
          ) : openedMailto ? (
            <div className="py-5 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-teal-soft mx-auto flex items-center justify-center">
                <CheckIcon className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="font-serif-display font-bold text-lg text-primary m-0">
                  Ready in Your Email App
                </h4>
                <p className="text-xs sm:text-sm text-secondary m-0">
                  Your feedback email to{" "}
                  <strong className="font-mono-num text-primary">
                    {FEEDBACK_TARGET_EMAIL}
                  </strong>{" "}
                  has been prepared.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <a
                  href={openedMailto}
                  className="btn-primary px-5 py-2.5 rounded-xl text-xs no-underline inline-flex items-center gap-1"
                >
                  Open Email App ↗
                </a>
                <button
                  type="button"
                  onClick={() => onCopyFallbackText(fallbackMail.text)}
                  className="px-4 py-2.5 rounded-xl bg-subtle border border-warm text-xs font-bold text-primary"
                >
                  Copy Feedback
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-surface border border-warm text-xs font-bold text-secondary"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {directEmailEnabled === false && (
                <div className="px-3 py-2 rounded-xl bg-subtle/70 border border-warm text-11 text-muted">
                  Direct background mail isn&apos;t set in{" "}
                  <span className="font-mono-num text-primary">.env.local</span>{" "}
                  yet — submitting will open your email app pre-addressed to{" "}
                  <span className="font-mono-num text-primary">
                    {FEEDBACK_TARGET_EMAIL}
                  </span>
                  .
                </div>
              )}

              {/* Experience rating */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-primary">
                    How did the trip planning flow feel?
                  </label>
                  <span className="text-11 font-mono-num text-accent font-bold">
                    {rating}/5 · {RATING_LABELS[rating]}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={`flex-1 h-9 rounded-xl border text-base font-bold transition ${
                        star <= rating
                          ? "bg-amber-soft text-amber border-[var(--accent-amber)]/35"
                          : "bg-subtle text-muted border-warm hover:border-strong"
                      }`}
                      aria-label={`Rate ${star} out of 5 (${RATING_LABELS[star]})`}
                      aria-pressed={rating === star}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              {/* Category selector */}
              <div>
                <label className="block text-xs font-bold text-primary mb-1.5">
                  Which part of the experience?
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {FEEDBACK_CATEGORIES.map((cat) => {
                    const selected = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={`px-3 py-1.5 rounded-full text-11 font-bold border transition ${
                          selected
                            ? "bg-accent-soft border-[var(--accent-primary)]/40"
                            : "bg-subtle text-secondary border-warm hover:text-primary"
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Message */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="tb-feedback-message"
                    className="text-xs font-bold text-primary"
                  >
                    Your Feedback <span className="text-accent">*</span>
                  </label>
                  <span className="text-10 font-mono-num text-muted">
                    {message.trim().length} / 3000
                  </span>
                </div>
                <textarea
                  id="tb-feedback-message"
                  required
                  minLength={5}
                  rows={3}
                  maxLength={3000}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="What felt smooth, what was confusing, or what would make this flow better?"
                  className="input-tactile w-full rounded-xl px-3.5 py-2 text-sm leading-relaxed"
                />
              </div>

              {/* Optional traveler details (2-col via tb-form-2col) */}
              <div className="tb-form-2col">
                <div>
                  <label
                    htmlFor="tb-feedback-name"
                    className="block text-xs font-bold text-primary mb-1"
                  >
                    Your Name{" "}
                    <span className="text-muted font-normal">(optional)</span>
                  </label>
                  <input
                    id="tb-feedback-name"
                    type="text"
                    maxLength={120}
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder="Traveler name"
                    className="input-tactile w-full rounded-xl px-3.5 py-2 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="tb-feedback-email"
                    className="block text-xs font-bold text-primary mb-1"
                  >
                    Reply Email{" "}
                    <span className="text-muted font-normal">(optional)</span>
                  </label>
                  <input
                    id="tb-feedback-email"
                    type="email"
                    maxLength={254}
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input-tactile w-full rounded-xl px-3.5 py-2 text-xs sm:text-sm"
                  />
                </div>
              </div>

              {/* Flow context opt-in */}
              <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-subtle/60 border border-warm text-xs text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeContext}
                  onChange={(e) => setIncludeContext(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  Include current screen context (
                  <span className="font-mono-num text-primary">
                    {flowContext.activeView}
                    {flowContext.studioTab ? ` · ${flowContext.studioTab}` : ""}
                    {flowContext.destination
                      ? ` · ${flowContext.destination}`
                      : ""}
                  </span>
                  )
                </span>
              </label>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-accent-soft border border-[var(--accent-primary)]/35 space-y-2">
                  <p className="text-xs font-semibold text-primary m-0">
                    {errorMsg}
                  </p>
                  {showFallbackActions && (
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={fallbackMail.mailtoHref}
                        className="px-3 py-1.5 rounded-lg bg-surface border border-warm text-11 font-bold text-primary hover:border-strong no-underline inline-flex items-center gap-1"
                      >
                        Open Email App ({FEEDBACK_TARGET_EMAIL}) ↗
                      </a>
                      <button
                        type="button"
                        onClick={() => onCopyFallbackText(fallbackMail.text)}
                        className="px-3 py-1.5 rounded-lg bg-subtle border border-warm text-11 font-bold text-primary hover:border-strong"
                      >
                        Copy Feedback Text
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-subtle border border-warm text-xs font-bold text-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary px-5 py-2.5 rounded-xl text-xs"
                >
                  {submitting
                    ? "Sending Feedback..."
                    : directEmailEnabled === false
                      ? "Open Email App ↗"
                      : "Send Feedback"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
