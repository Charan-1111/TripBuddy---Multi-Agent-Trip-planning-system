import Link from "next/link";
import { Icon } from "@/components/Icon";

type SignupActionsProps = {
  emailUpdates: boolean;
  notice: string;
  isSubmitting: boolean;
  isSubmitted: boolean;
  onEmailUpdatesChange: (checked: boolean) => void;
};

export function SignupActions({
  emailUpdates,
  notice,
  isSubmitting,
  isSubmitted,
  onEmailUpdatesChange,
}: SignupActionsProps) {
  return (
    <section className="signup-card signup-actions-card" aria-label="Complete your sign-up">
      <label className="consent-option">
        <input
          checked={emailUpdates}
          onChange={(event) => onEmailUpdatesChange(event.target.checked)}
          type="checkbox"
        />
        <span>
          Send me occasional TripBuddy planning tips and product updates.
          <strong> You can opt out at any time.</strong>
        </span>
      </label>
      {notice && (
        <p
          className={`signup-notice${isSubmitted ? " signup-notice-success" : ""}`}
          role="status"
        >
          {notice}
        </p>
      )}

      <button
        className="submit-button signup-submit-button"
        disabled={isSubmitting || isSubmitted}
        type="submit"
      >
        <span>
          {isSubmitting
            ? "Creating account..."
            : isSubmitted
              ? "Verification email sent"
              : "Create my TripBuddy account"}
        </span>
        <Icon name="arrow-right" />
      </button>

      <p className="existing-account">
        Already have a TripBuddy account? <Link href="/#sign-in">Sign in</Link>
      </p>
    </section>
  );
}
