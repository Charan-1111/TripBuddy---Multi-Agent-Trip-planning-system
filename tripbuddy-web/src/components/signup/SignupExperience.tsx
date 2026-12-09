"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { PersonalizationPreview } from "@/components/signup/PersonalizationPreview";
import { SignupIntro } from "@/components/signup/SignupIntro";
import { SignupForm } from "@/components/signup/SignupForm";
import type { SignupProfile } from "@/components/signup/SignupProfile";
import { TripBuddyPromise } from "@/components/signup/TripBuddyPromise";
import { WelcomePassCard } from "@/components/signup/WelcomePassCard";
import { VerificationCodeInput } from "@/components/verification/VerificationCodeInput";

const initialProfile: SignupProfile = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  passwordVisible: false,
  whatsappUpdates: false,
  emailUpdates: false,
  termsAccepted: false,
  selectedStyles: [],
  dietary: "",
  pace: "",
  stay: "",
  entourage: "",
  notice: "",
};

export function SignupExperience() {
  const router = useRouter();
  const [profile, setProfile] = useState(initialProfile);
  const [step, setStep] = useState<1 | 2>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [userId, setUserId] = useState("");
  const [verificationEmail, setVerificationEmail] = useState("");
  const [termsError, setTermsError] = useState(false);
  const [isOtpOpen, setIsOtpOpen] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpNotice, setOtpNotice] = useState("");
  const [otpStatus, setOtpStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [isVerifying, setIsVerifying] = useState(false);

  function updateProfile<K extends keyof SignupProfile>(
    key: K,
    value: SignupProfile[K],
  ) {
    setProfile((current) => ({ ...current, [key]: value }));
  }

  function toggleTravelStyle(style: string) {
    setProfile((current) => ({
      ...current,
      notice: "",
      selectedStyles: current.selectedStyles.includes(style)
        ? current.selectedStyles.filter((selected) => selected !== style)
        : [...current.selectedStyles, style],
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (profile.selectedStyles.length < 2) {
      updateProfile("notice", "Choose at least two travel styles to build your profile.");
      return;
    }
    if (!userId) {
      updateProfile("notice", "Verify your email before saving your travel profile.");
      return;
    }

    setIsSubmitting(true);
    updateProfile("notice", "");

    try {
      const response = await fetch("/api/account/user/details", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          name: profile.fullName.trim(),
          email: profile.email.trim(),
          mobile_number: profile.phone.trim(),
          travel_preferences: {
            interests: profile.selectedStyles,
            dietary_preference: profile.dietary,
            sightseeing_pace: profile.pace,
            stay_type: profile.stay,
            usual_travel_group: profile.entourage,
            notification_preferences: {
              email_updates: profile.emailUpdates,
              whatsapp_updates: profile.whatsappUpdates,
            },
          },
        }),
      });
      const result = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(result.message || "Unable to save your travel profile.");
      }

      updateProfile("notice", "Travel DNA saved. Your TripBuddy profile is ready.");
      setIsSubmitted(true);
      router.replace("/traveler-home");
    } catch (error) {
      updateProfile(
        "notice",
        error instanceof Error
          ? error.message
          : "Unable to save your travel profile. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleVerifyEmail() {
    if (!profile.termsAccepted) {
      setTermsError(true);
      return;
    }
    if (!profile.fullName.trim() || !profile.email.trim() || !profile.password) {
      updateProfile("notice", "Enter your name, email, and password before verification.");
      return;
    }
    if (profile.password.length < 8) {
      updateProfile("notice", "Use a password with at least 8 characters.");
      return;
    }
    updateProfile("notice", "");
    setOtp("");
    setOtpStatus("sending");
    setOtpNotice("Sending your verification code...");
    setIsOtpOpen(true);
    setIsSubmitting(true);

    try {
      const response = userId
        ? await fetch("/api/auth/resend-otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: verificationEmail || profile.email.trim(),
              name: profile.fullName.trim(),
            }),
          })
        : await fetch("/api/auth/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: profile.fullName.trim(),
              email: profile.email.trim(),
              password: profile.password,
              isTermsAccepted: profile.termsAccepted,
              mobileNum: profile.phone.trim(),
              notificationsOptIn: profile.whatsappUpdates ? ["whatsapp"] : [],
            }),
          });
      const result = (await response.json()) as { message?: string };
      if (!response.ok) throw new Error(result.message || "Unable to send verification code.");

      if (!userId) {
        const createdUserId = response.headers.get("X-User-ID");
        if (!createdUserId) {
          throw new Error("Account created, but the service did not return a user ID.");
        }
        setUserId(createdUserId);
        setVerificationEmail(profile.email.trim());
      }

      setOtpStatus("sent");
      setOtpNotice(`Enter the 6-digit code sent to ${verificationEmail || profile.email.trim()}.`);
    } catch (error) {
      setOtpStatus("error");
      setOtpNotice(
        error instanceof Error ? error.message : "Unable to send verification code.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleOtpSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (otpStatus !== "sent") return;
    if (otp.replace(/\D/g, "").length !== 6) {
      setOtpNotice("Enter all 6 digits to continue.");
      return;
    }

    setIsVerifying(true);
    setOtpNotice("");
    try {
      const response = await fetch("/api/auth/verify-email", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: verificationEmail || profile.email.trim(), otp }),
      });
      const result = (await response.json()) as { message?: string };
      if (!response.ok) throw new Error(result.message || "The verification code is invalid.");

      setIsOtpOpen(false);
      setStep(2);
      updateProfile("notice", "");
    } catch (error) {
      setOtpNotice(error instanceof Error ? error.message : "Unable to verify email.");
    } finally {
      setIsVerifying(false);
    }
  }

  async function handleResendOtp() {
    setIsVerifying(true);
    setOtpStatus("sending");
    setOtpNotice("");
    try {
      const response = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: verificationEmail || profile.email.trim(),
          name: profile.fullName.trim(),
        }),
      });
      const result = (await response.json()) as { message?: string };
      if (!response.ok) throw new Error(result.message || "Unable to resend the code.");
      setOtpStatus("sent");
      setOtpNotice("A new verification code has been sent.");
    } catch (error) {
      setOtpStatus("error");
      setOtpNotice(error instanceof Error ? error.message : "Unable to resend the code.");
    } finally {
      setIsVerifying(false);
    }
  }

  return (
    <>
      <SignupIntro step={step} />
      <div className="signup-layout">
        {step === 1 ? (
          <SignupForm
            step={1}
            isSubmitting={isSubmitting}
            isSubmitted={isSubmitted}
            onProfileChange={updateProfile}
            onSubmit={handleSubmit}
            onToggleStyle={toggleTravelStyle}
            onVerifyEmail={handleVerifyEmail}
            onTermsAcceptedChange={(checked) => {
              updateProfile("termsAccepted", checked);
              if (checked) setTermsError(false);
            }}
            termsError={termsError}
            profile={profile}
          />
        ) : (
          <SignupForm
            step={2}
            isSubmitting={isSubmitting}
            isSubmitted={isSubmitted}
            onProfileChange={updateProfile}
            onSubmit={handleSubmit}
            onToggleStyle={toggleTravelStyle}
            onVerifyEmail={handleVerifyEmail}
            onTermsAcceptedChange={(checked) => {
              updateProfile("termsAccepted", checked);
              if (checked) setTermsError(false);
            }}
            termsError={termsError}
            profile={profile}
          />
        )}
        <aside className="signup-sidebar" aria-label="TripBuddy profile preview">
          <WelcomePassCard />
          <PersonalizationPreview
            pace={profile.pace}
            selectedStyles={profile.selectedStyles}
            stay={profile.stay}
          />
          <TripBuddyPromise />
        </aside>
      </div>

      {isOtpOpen && (
        <div className="otp-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setIsOtpOpen(false);
        }}>
          <section className="otp-modal" role="dialog" aria-modal="true" aria-labelledby="otp-modal-title">
            <button className="otp-modal-close" type="button" aria-label="Close verification" onClick={() => setIsOtpOpen(false)}>
              <Icon name="close" />
            </button>
            <span className="otp-modal-icon"><Icon name="mail" /></span>
            <h2 id="otp-modal-title">Verify your email</h2>
            <p>
              {otpStatus === "sending"
                ? "Sending your verification code to "
                : otpStatus === "sent"
                  ? "We sent a 6-digit code to "
                  : "We could not send a code to "}
              <strong>{profile.email.trim()}</strong>
            </p>
            <form onSubmit={handleOtpSubmit}>
              <VerificationCodeInput code={otp} onCodeChange={setOtp} />
              {otpNotice && <p className="signup-notice" role="status">{otpNotice}</p>}
              <button className="submit-button signup-submit-button" disabled={isVerifying || otpStatus !== "sent"} type="submit">
                <span>{isVerifying ? "Verifying..." : "Verify email"}</span>
                <Icon name="arrow-right" />
              </button>
              <button className="otp-resend-button" disabled={isVerifying || otpStatus === "sending"} type="button" onClick={handleResendOtp}>
                {otpStatus === "error" ? "Try again" : "Resend code"}
              </button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
