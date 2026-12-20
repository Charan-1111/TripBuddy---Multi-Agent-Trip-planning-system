"use client";

import { useEffect, useRef, useState } from "react";
import {
  fetchIssueServiceStatus,
  submitGithubIssue,
} from "../../services/issueApi";
import {
  GITHUB_ISSUES_BASE_URL,
  ISSUE_TYPES,
  formatGithubIssue,
  validateGithubIssuePayload,
  type IssueFlowContext,
  type IssueTypeId,
} from "../../utils/githubIssue";
import { CheckIcon } from "./Artwork";

interface ReportIssueFormProps {
  defaultName?: string;
  defaultEmail?: string;
  flowContext: IssueFlowContext;
  onClose: () => void;
  onSuccessToast: (message: string) => void;
  onCopyFallbackText: (markdown: string) => void;
}

export function ReportIssueForm({
  defaultName = "",
  defaultEmail = "",
  flowContext,
  onClose,
  onSuccessToast,
  onCopyFallbackText,
}: ReportIssueFormProps) {
  const [issueType, setIssueType] = useState<IssueTypeId>("bug");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [stepsToReproduce, setStepsToReproduce] = useState("");
  const [expectedBehavior, setExpectedBehavior] = useState("");
  const [reporterName, setReporterName] = useState(defaultName);
  const [reporterContact, setReporterContact] = useState(defaultEmail);
  const [includeContext, setIncludeContext] = useState(true);
  const [showExtraDetails, setShowExtraDetails] = useState(false);

  const [directApiEnabled, setDirectApiEnabled] = useState<boolean | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const [openedExternalUrl, setOpenedExternalUrl] = useState<string | null>(
    null,
  );
  const [createdIssue, setCreatedIssue] = useState<{
    number?: number;
    url: string;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchIssueServiceStatus(controller.signal).then((status) => {
      if (!controller.signal.aborted) {
        setDirectApiEnabled(status.directApiEnabled);
      }
    });
    return () => {
      controller.abort();
      abortRef.current?.abort();
    };
  }, []);

  const draftFormatted = formatGithubIssue({
    issueType,
    title: title.trim() || "TripBuddy issue report",
    description: description.trim() || "(Describe the issue here)",
    ...(stepsToReproduce.trim()
      ? { stepsToReproduce: stepsToReproduce.trim() }
      : {}),
    ...(expectedBehavior.trim()
      ? { expectedBehavior: expectedBehavior.trim() }
      : {}),
    ...(reporterName.trim() ? { reporterName: reporterName.trim() } : {}),
    ...(reporterContact.trim()
      ? { reporterContact: reporterContact.trim() }
      : {}),
    ...(includeContext ? { context: flowContext } : {}),
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const candidate = {
      issueType,
      title,
      description,
      ...(stepsToReproduce.trim()
        ? { stepsToReproduce: stepsToReproduce.trim() }
        : {}),
      ...(expectedBehavior.trim()
        ? { expectedBehavior: expectedBehavior.trim() }
        : {}),
      ...(reporterName.trim() ? { reporterName: reporterName.trim() } : {}),
      ...(reporterContact.trim()
        ? { reporterContact: reporterContact.trim() }
        : {}),
      ...(includeContext ? { context: flowContext } : {}),
    };

    const validated = validateGithubIssuePayload(candidate);
    if (!validated.ok) {
      setErrorMsg(validated.message);
      setFallbackUrl(null);
      return;
    }

    const formatted = formatGithubIssue(validated.data);

    // When direct server GITHUB_TOKEN is not configured, open prefilled GitHub issue directly
    if (directApiEnabled === false) {
      setErrorMsg(null);
      setFallbackUrl(null);
      window.open(formatted.newIssueUrl, "_blank", "noopener,noreferrer");
      setOpenedExternalUrl(formatted.newIssueUrl);
      onSuccessToast("Opened prefilled GitHub issue form!");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setSubmitting(true);
    setErrorMsg(null);
    setFallbackUrl(null);

    const res = await submitGithubIssue(validated.data, controller.signal);
    if (controller.signal.aborted) {
      setSubmitting(false);
      return;
    }

    setSubmitting(false);
    if (res.success && res.issueUrl) {
      setCreatedIssue({ number: res.issueNumber, url: res.issueUrl });
      onSuccessToast(
        res.issueNumber
          ? `GitHub Issue #${res.issueNumber} created!`
          : "GitHub Issue created!",
      );
      return;
    }

    setErrorMsg(res.message);
    setFallbackUrl(res.fallbackUrl ?? formatted.newIssueUrl);
  }

  if (createdIssue) {
    return (
      <div className="py-5 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-teal-soft mx-auto flex items-center justify-center">
          <CheckIcon className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h4 className="font-serif-display font-bold text-lg text-primary m-0">
            {createdIssue.number
              ? `GitHub Issue #${createdIssue.number} Created`
              : "GitHub Issue Created"}
          </h4>
          <p className="text-xs sm:text-sm text-secondary m-0">
            Your issue has been submitted directly to the TripBuddy repository.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          <a
            href={createdIssue.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary px-5 py-2.5 rounded-xl text-xs no-underline inline-flex items-center gap-1"
          >
            View Issue on GitHub ↗
          </a>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-subtle border border-warm text-xs font-bold text-primary"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  if (openedExternalUrl) {
    return (
      <div className="py-5 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-teal-soft mx-auto flex items-center justify-center">
          <CheckIcon className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h4 className="font-serif-display font-bold text-lg text-primary m-0">
            Prefilled Issue Ready on GitHub
          </h4>
          <p className="text-xs sm:text-sm text-secondary m-0">
            If the tab didn&apos;t open automatically, use the button below to
            submit directly on{" "}
            <strong className="font-mono-num text-primary">
              Charan-1111/TripBuddy/issues
            </strong>
            .
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          <a
            href={openedExternalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary px-5 py-2.5 rounded-xl text-xs no-underline inline-flex items-center gap-1"
          >
            Open Prefilled Issue on GitHub ↗
          </a>
          <button
            type="button"
            onClick={() =>
              onCopyFallbackText(
                `${draftFormatted.title}\n\n${draftFormatted.body}`,
              )
            }
            className="px-4 py-2.5 rounded-xl bg-subtle border border-warm text-xs font-bold text-primary"
          >
            Copy Markdown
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
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-subtle/70 border border-warm text-11">
        <span className="text-muted">
          {directApiEnabled === false
            ? "Opens prefilled on GitHub (add GITHUB_TOKEN in .env.local for direct API post)"
            : "Target repository issues:"}
        </span>
        <a
          href={GITHUB_ISSUES_BASE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono-num font-bold text-accent hover:underline"
        >
          TripBuddy/issues ↗
        </a>
      </div>

      {/* Issue type */}
      <div>
        <label className="block text-xs font-bold text-primary mb-1.5">
          Issue Type
        </label>
        <div className="flex flex-wrap gap-1.5">
          {ISSUE_TYPES.map((item) => {
            const selected = issueType === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setIssueType(item.id)}
                className={`px-3 py-1.5 rounded-full text-11 font-bold border transition ${
                  selected
                    ? "bg-accent-soft border-[var(--accent-primary)]/40"
                    : "bg-subtle text-secondary border-warm hover:text-primary"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Title */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label
            htmlFor="tb-issue-title"
            className="text-xs font-bold text-primary"
          >
            Issue Title <span className="text-accent">*</span>
          </label>
          <span className="text-10 font-mono-num text-muted">
            {title.trim().length} / 200
          </span>
        </div>
        <input
          id="tb-issue-title"
          type="text"
          required
          minLength={3}
          maxLength={200}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="Short summary (e.g., Clarify step resets selected date)"
          className="input-tactile w-full rounded-xl px-3.5 py-2 text-sm"
        />
      </div>

      {/* Description */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label
            htmlFor="tb-issue-description"
            className="text-xs font-bold text-primary"
          >
            Description <span className="text-accent">*</span>
          </label>
          <span className="text-10 font-mono-num text-muted">
            {description.trim().length} / 5000
          </span>
        </div>
        <textarea
          id="tb-issue-description"
          required
          minLength={5}
          rows={3}
          maxLength={5000}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="Describe what happened, what screen you were on, or what improvement you'd like..."
          className="input-tactile w-full rounded-xl px-3.5 py-2 text-sm leading-relaxed"
        />
      </div>

      {/* Optional steps & expected behavior toggle */}
      <div>
        <button
          type="button"
          onClick={() => setShowExtraDetails((prev) => !prev)}
          className="text-11 font-bold text-accent bg-transparent border-0 p-0 hover:underline"
        >
          {showExtraDetails
            ? "Hide reproduction steps ▲"
            : "+ Add steps to reproduce & expected behavior (optional)"}
        </button>

        {showExtraDetails && (
          <div className="mt-2 space-y-2.5">
            <div>
              <label
                htmlFor="tb-issue-steps"
                className="block text-xs font-bold text-primary mb-1"
              >
                Steps to Reproduce
              </label>
              <textarea
                id="tb-issue-steps"
                rows={2}
                maxLength={2000}
                value={stepsToReproduce}
                onChange={(e) => setStepsToReproduce(e.target.value)}
                placeholder="1. Go to Discover&#10;2. Enter prompt..."
                className="input-tactile w-full rounded-xl px-3.5 py-2 text-xs sm:text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="tb-issue-expected"
                className="block text-xs font-bold text-primary mb-1"
              >
                Expected Behavior
              </label>
              <input
                id="tb-issue-expected"
                type="text"
                maxLength={1500}
                value={expectedBehavior}
                onChange={(e) => setExpectedBehavior(e.target.value)}
                placeholder="What did you expect to happen?"
                className="input-tactile w-full rounded-xl px-3.5 py-2 text-xs sm:text-sm"
              />
            </div>
          </div>
        )}
      </div>

      {/* Optional reporter info (2-column row via tb-form-2col) */}
      <div className="tb-form-2col">
        <div>
          <label
            htmlFor="tb-issue-name"
            className="block text-xs font-bold text-primary mb-1"
          >
            Your Name <span className="text-muted font-normal">(optional)</span>
          </label>
          <input
            id="tb-issue-name"
            type="text"
            maxLength={120}
            value={reporterName}
            onChange={(e) => setReporterName(e.target.value)}
            placeholder="Name or @github"
            className="input-tactile w-full rounded-xl px-3.5 py-2 text-xs sm:text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="tb-issue-contact"
            className="block text-xs font-bold text-primary mb-1"
          >
            Email / Handle{" "}
            <span className="text-muted font-normal">(optional)</span>
          </label>
          <input
            id="tb-issue-contact"
            type="text"
            maxLength={160}
            value={reporterContact}
            onChange={(e) => setReporterContact(e.target.value)}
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
          Attach current flow context (
          <span className="font-mono-num text-primary">
            {flowContext.activeView}
            {flowContext.studioTab ? ` · ${flowContext.studioTab}` : ""}
            {flowContext.destination ? ` · ${flowContext.destination}` : ""}
          </span>
          )
        </span>
      </label>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-accent-soft border border-[var(--accent-primary)]/35 space-y-2">
          <p className="text-xs font-semibold text-primary m-0">{errorMsg}</p>
          {fallbackUrl && (
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={fallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-surface border border-warm text-11 font-bold text-primary hover:border-strong no-underline inline-flex items-center gap-1"
              >
                Open Prefilled Issue on GitHub ↗
              </a>
              <button
                type="button"
                onClick={() =>
                  onCopyFallbackText(
                    `${draftFormatted.title}\n\n${draftFormatted.body}`,
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-subtle border border-warm text-11 font-bold text-primary hover:border-strong"
              >
                Copy Issue Markdown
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
            ? "Submitting to GitHub..."
            : directApiEnabled === false
              ? "Continue to GitHub Issue ↗"
              : "Submit Issue to GitHub"}
        </button>
      </div>
    </form>
  );
}
