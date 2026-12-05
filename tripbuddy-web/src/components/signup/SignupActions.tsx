import Link from "next/link";
import { Icon } from "@/components/Icon";

type SignupActionsProps = {
  notice: string;
  isSubmitting: boolean;
  isSubmitted: boolean;
};

export function SignupActions({
  notice,
  isSubmitting,
  isSubmitted,
}: SignupActionsProps) {
  return (
    <section className="signup-card signup-actions-card" aria-label="Complete your sign-up">
      {notice && (
        <p
          className={`signup-notice${isSubmitted ? " signup-notice-success" : ""}`}
          role="status"
        >
          {notice}
        </p>
      )}

      <div className="signup-action-buttons">
        <Link className="skip-preferences-button" href="/">
          Skip for now
        </Link>
        <button
          className="submit-button signup-submit-button"
          disabled={isSubmitting || isSubmitted}
          type="submit"
        >
          <span>
            {isSubmitting
              ? "Saving preferences..."
              : isSubmitted
                ? "Preferences saved"
                : "Save preferences & continue"}
          </span>
          <Icon name="arrow-right" />
        </button>
      </div>
    </section>
  );
}
