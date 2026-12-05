import Link from "next/link";
import { Icon } from "@/components/Icon";

const securityPoints = [
  {
    title: "Use a unique password",
    description: "Avoid reusing a password from another account.",
    icon: "lock" as const,
  },
  {
    title: "Confirm the recovery request",
    description: "The emailed reset link confirms account ownership.",
    icon: "check" as const,
  },
  {
    title: "Review active sessions",
    description: "Session controls depend on the connected account service.",
    icon: "route" as const,
  },
];

const nextSteps = [
  "Open the reset link sent to your email.",
  "Choose a new password that meets each requirement.",
  "Return to sign in and use the new password.",
];

export function PasswordSecurityGuidance() {
  return (
    <aside className="password-security-sidebar" aria-label="Password update guidance">
      <section className="password-security-overview">
        <div className="password-security-label">
          <Icon name="shield" />
          Password security
          <span>Email reset</span>
        </div>
        <h2>Keep your account and trip plans protected.</h2>
        <p>
          Reset links are single-use and expire after 15 minutes. Session
          management is not enabled yet.
        </p>

        <div className="password-security-list" aria-label="Security suggestions">
          {securityPoints.map((point) => (
            <div className="password-security-item" key={point.title}>
              <span className="password-security-icon">
                <Icon name={point.icon} />
              </span>
              <span>
                <strong>{point.title}</strong>
                <small>{point.description}</small>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="password-next-steps" aria-labelledby="password-next-title">
        <h2 id="password-next-title">
          <Icon name="question" />
          What happens next?
        </h2>
        <ol>
          {nextSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="password-preview-note">
          Password reset updates the account password; it does not create or
          revoke sessions.
        </p>
      </section>

      <div className="password-not-requested">
        <Icon name="shield" />
        <span>
          <strong>Didn&apos;t request a password reset?</strong>
          <small>Ignore the email unless you opened its reset link.</small>
        </span>
        <Link href="/password-reset" aria-label="Return to recovery methods">
          Reset
        </Link>
      </div>
    </aside>
  );
}
