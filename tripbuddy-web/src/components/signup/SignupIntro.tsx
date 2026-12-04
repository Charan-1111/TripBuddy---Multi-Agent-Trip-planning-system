import { SignupProgress } from "@/components/signup/SignupProgress";

export function SignupIntro({ step = 1 }: { step?: 1 | 2 }) {
  return (
    <section className="signup-intro" aria-labelledby="signup-title">
      <div className="signup-announcement">
        <span className="announcement-dot" aria-hidden="true" />
        <span>Your TripBuddy profile starts here</span>
        <span className="announcement-separator" aria-hidden="true">
          ·
        </span>
        <strong>Shape your travel recommendations</strong>
      </div>
      <div className="signup-intro-row">
        <div>
          <h1 id="signup-title">
            Create your <em>TripBuddy</em> account
          </h1>
          <p>
            Build your traveler profile and tell us how you like to explore.
            We will shape every recommendation around your pace, palate, and
            interests.
          </p>
        </div>
        <div className="signup-step-note">
          <strong>Step {step === 1 ? "01" : "02"} of 03</strong>
          <span>Estimated completion: 2 min</span>
        </div>
      </div>
      <SignupProgress step={step} />
    </section>
  );
}
