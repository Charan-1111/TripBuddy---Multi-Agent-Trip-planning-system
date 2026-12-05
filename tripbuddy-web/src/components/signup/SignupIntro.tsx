import { SignupProgress } from "@/components/signup/SignupProgress";

export function SignupIntro({ step = 1 }: { step?: 1 | 2 }) {
  return (
    <section
      className={`signup-intro${step === 2 ? " signup-intro-travel" : ""}`}
      aria-labelledby="signup-title"
    >
      <div className="signup-announcement">
        <span className="announcement-dot" aria-hidden="true" />
        <span>
          {step === 1 ? "Your TripBuddy profile starts here" : "Email verified"}
        </span>
        <span className="announcement-separator" aria-hidden="true">
          ·
        </span>
        <strong>
          {step === 1
            ? "Shape your travel recommendations"
            : "Personalize your next trip"}
        </strong>
      </div>
      <div className="signup-intro-row">
        <div>
          <h1 id="signup-title">
            {step === 1 ? (
              <>Create your <em>TripBuddy</em> account</>
            ) : (
              <>Calibrate your <em>Travel DNA</em></>
            )}
          </h1>
          <p>
            {step === 1
              ? "Build your traveler profile and tell us how you like to explore. We will shape every recommendation around your pace, palate, and interests."
              : "Tell TripBuddy how you like to explore. We will shape your travel ideas around your pace, palate, and stay style. You can skip this step and personalize later."}
          </p>
        </div>
        <div className="signup-step-note">
          <strong>Step {step === 1 ? "01" : "02"} of 03</strong>
          <span>
            {step === 1
              ? "Estimated completion: 2 min"
              : "Travel preferences · Optional"}
          </span>
        </div>
      </div>
      <SignupProgress step={step} />
    </section>
  );
}
