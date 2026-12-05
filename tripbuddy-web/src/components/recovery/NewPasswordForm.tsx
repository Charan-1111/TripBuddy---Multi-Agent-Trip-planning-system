"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";

const passwordRules = [
  {
    label: "At least 8 characters",
    isMet: (password: string) => password.length >= 8,
  },
  {
    label: "Uppercase and lowercase letters",
    isMet: (password: string) => /[a-z]/.test(password) && /[A-Z]/.test(password),
  },
  {
    label: "At least one number",
    isMet: (password: string) => /\d/.test(password),
  },
  {
    label: "At least one special symbol",
    isMet: (password: string) => /[^A-Za-z0-9]/.test(password),
  },
];

type PasswordFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggleVisibility: () => void;
  invalid?: boolean;
};

function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggleVisibility,
  invalid = false,
}: PasswordFieldProps) {
  return (
    <div className="new-password-field">
      <div className="input-wrap new-password-input-wrap">
        <Icon className="input-icon" name="lock" />
        <input
          aria-invalid={invalid}
          autoComplete="new-password"
          id={id}
          minLength={8}
          name={id}
          onChange={(event) => onChange(event.target.value)}
          required
          type={visible ? "text" : "password"}
          value={value}
        />
        <button
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="password-toggle"
          onClick={onToggleVisibility}
          type="button"
        >
          <Icon name={visible ? "eye-off" : "eye"} />
        </button>
      </div>
    </div>
  );
}

export function NewPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const ruleResults = passwordRules.map((rule) => ({
    ...rule,
    passed: rule.isMet(password),
  }));
  const strength = ruleResults.filter((rule) => rule.passed).length;
  const strengthLabel =
    password.length === 0
      ? "Not set"
      : strength < 2
        ? "Weak"
        : strength < 4
          ? "Fair"
          : "Strong";
  const passwordsMatch = confirmation.length > 0 && password === confirmation;
  const passwordsMismatch = confirmation.length > 0 && password !== confirmation;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (strength !== passwordRules.length) {
      setNotice("Meet each password requirement before submitting.");
      return;
    }

    if (password !== confirmation) {
      setNotice("The passwords do not match. Check both fields and try again.");
      return;
    }

    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) {
      setNotice("This reset link is missing its token. Request a new reset link.");
      return;
    }

    setIsSubmitting(true);
    setNotice("");
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword: password }),
      });
      const result = (await response.json()) as { message?: string };
      if (!response.ok) {
        throw new Error(result.message || "Unable to update your password.");
      }

      setIsSubmitted(true);
      window.history.replaceState(null, "", "/new-password");
      setNotice("Password updated. You can now sign in with your new password.");
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Unable to update your password. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="new-password-card" aria-labelledby="new-password-title">
      <div className="new-password-card-accent" aria-hidden="true" />
      <div className="new-password-card-content">
        <div className="recovery-eyebrow">
          <Icon name="lock" />
          <span>Secure password setup</span>
        </div>
        <h1 id="new-password-title">Create a new password</h1>
        <p className="new-password-intro">
          Choose a new password to complete your account recovery.
        </p>

        <div className="password-account-preview">
          <span className="password-account-icon">
            <Icon name="user" />
          </span>
          <span className="password-account-copy">
            <small>Reset link</small>
            <strong>Single use · Expires in 15 minutes</strong>
          </span>
        </div>

        <form className="new-password-form" onSubmit={handleSubmit}>
          <div className="password-form-heading">
            <label htmlFor="new-password">New password</label>
            <small>Minimum 8 characters</small>
          </div>
          <PasswordField
            id="new-password"
            label="New password"
            onChange={(value) => {
              setPassword(value);
              setNotice("");
            }}
            onToggleVisibility={() => setPasswordVisible((visible) => !visible)}
            value={password}
            visible={passwordVisible}
          />

          <div className="password-strength-panel">
            <div className="password-strength-heading">
              <span>Password strength</span>
              <strong className={`strength-label strength-${strength}`}>
                {strengthLabel}
                {password && ` (${strength}/4)`}
              </strong>
            </div>
            <div
              aria-label={`Password strength: ${strengthLabel}`}
              className="password-strength-meter"
              role="meter"
              aria-valuemin={0}
              aria-valuemax={4}
              aria-valuenow={strength}
            >
              {passwordRules.map((rule, index) => (
                <span
                  aria-hidden="true"
                  className={index < strength ? `is-active strength-${strength}` : ""}
                  key={rule.label}
                />
              ))}
            </div>
          </div>

          <ul className="password-requirements" aria-label="Password requirements">
            {ruleResults.map((rule) => (
              <li className={rule.passed ? "is-met" : ""} key={rule.label}>
                <Icon name="check" />
                {rule.label}
              </li>
            ))}
          </ul>

          <div className="password-confirm-heading">
            <label className="field-label" htmlFor="confirm-password">
              Confirm new password
            </label>
            {passwordsMatch && (
              <span aria-live="polite" className="password-match-status">
                <Icon name="check" />
                Passwords match
              </span>
            )}
            {passwordsMismatch && (
              <span aria-live="polite" className="password-mismatch-status">
                Passwords do not match
              </span>
            )}
          </div>
          <PasswordField
            id="confirm-password"
            invalid={passwordsMismatch}
            label="Confirm new password"
            onChange={(value) => {
              setConfirmation(value);
              setNotice("");
            }}
            onToggleVisibility={() => setConfirmationVisible((visible) => !visible)}
            value={confirmation}
            visible={confirmationVisible}
          />

          <button className="new-password-submit" disabled={isSubmitting || isSubmitted} type="submit">
            {isSubmitting ? "Updating password..." : isSubmitted ? "Password updated" : "Update password"}
            <Icon name="arrow-right" />
          </button>
          <Link className="new-password-cancel" href={isSubmitted ? "/#sign-in" : "/password-reset"}>
            {isSubmitted ? "Return to sign in" : "Cancel and return to recovery"}
          </Link>

          {notice && (
            <p className="new-password-notice" role="status">
              <Icon name="shield" />
              {notice}
            </p>
          )}
        </form>
      </div>
      <div className="new-password-card-footer">
        <Icon name="shield" />
        Reset token is single use and expires after 15 minutes
      </div>
    </section>
  );
}
