import Link from "next/link";
import { Icon } from "@/components/Icon";

const recoverySteps = [
  {
    icon: "mail" as const,
    title: "Request an email link",
    description: "If the email belongs to a verified account, we send a private reset link.",
  },
  {
    icon: "lock" as const,
    title: "Open the single-use link",
    description: "The link expires after 15 minutes and can only be used once.",
  },
  {
    icon: "check" as const,
    title: "Create a new password",
    description: "Choose a strong password you have not reused.",
  },
];

const recoveryQuestions = [
  {
    question: "How long is a reset link valid?",
    answer:
      "TripBuddy reset links expire after 15 minutes and can only be used once.",
  },
  {
    question: "What if I no longer have access to my email or phone?",
    answer:
      "Use the account-support process to confirm ownership. Do not share passwords or verification codes over chat.",
  },
];

export function RecoveryGuidance() {
  return (
    <aside className="recovery-sidebar" aria-label="Password recovery guidance">
      <section className="recovery-overview-card" aria-labelledby="recovery-overview-title">
        <div className="recovery-overview-label">
          <Icon name="shield" />
          Account recovery
          <span>Email</span>
        </div>
        <h2 id="recovery-overview-title">A careful way back into your account.</h2>
        <p>
          Reset links are sent by email only. Phone and WhatsApp recovery are
          not available yet.
        </p>
        <ul className="recovery-steps">
          {recoverySteps.map((step) => (
            <li key={step.title}>
              <span className="recovery-step-icon">
                <Icon name={step.icon} />
              </span>
              <span>
                <strong>{step.title}</strong>
                <small>{step.description}</small>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="recovery-faq-card" aria-labelledby="recovery-faq-title">
        <h2 id="recovery-faq-title">
          <Icon name="question" />
          Common recovery questions
        </h2>
        <div className="recovery-faq-list">
          {recoveryQuestions.map((item) => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
        <div className="recovery-support-card">
          <span className="support-kicker">
            <Icon name="support" />
            Need help?
          </span>
          <p>
            Contact the TripBuddy team if you need help recovering your account.
          </p>
          <Link href="mailto:hello@tripbuddy.ai?subject=Password%20recovery%20help">
            Contact TripBuddy
            <Icon name="arrow-right" />
          </Link>
        </div>
      </section>

      <div className="recovery-next-step">
        <span>
          <Icon name="lock" />
          Next step
        </span>
        <p>Use the secure link sent to your email to choose a new password.</p>
        <small>Phone recovery is not supported yet.</small>
      </div>
    </aside>
  );
}
