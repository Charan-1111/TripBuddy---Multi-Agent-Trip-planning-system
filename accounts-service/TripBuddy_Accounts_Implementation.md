# TripBuddy Accounts — Implementation Specification

**Status:** Proposed v1  
**Design reference:** [TripBuddy Stitch project](https://stitch.google.com/projects/12865293658680765676)

## Scope

Implement email and password registration, email verification, sign-in and sign-out, password recovery, account settings, and saved Travel DNA. Start with an accounts module in the existing FastAPI backend. The same API contract can support a separate accounts-service if TripBuddy later needs independent deployment.

## Screen-to-API mapping

| Stitch screen | Endpoint | Expected behavior |
|---|---|---|
| Sign Up & Travel Preferences | POST /auth/signup | Create a pending account and initiate email verification. Collect name, email, password, and acceptance of the displayed terms. Keep mobile optional and notification opt-ins unchecked by default. |
| OTP Verification | POST /auth/verify-email | Validate and consume the email code, mark the account verified, and establish a session. |
| OTP Verification | POST /auth/resend-verification | Send a replacement code after the cooldown. Invalidate the prior code when issuing a replacement. |
| Sign In | POST /auth/login | Verify credentials and establish a session for a verified account. For a user who supplies valid credentials but still needs verification, resume the verification flow. |
| Password Reset | POST /auth/forgot-password | Send a reset link when the account exists. Display the same confirmation for every email address. |
| Create New Password & Success | POST /auth/reset-password | Validate and consume the token, update the password, revoke active sessions, and direct the user to sign in again. |
| Account Settings & Security | GET /me, PATCH /me | Read the current account and update fields such as display name and optional mobile number. |
| Account Settings & Security | POST /me/change-password | Verify the current password before updating it. Revoke existing sessions and require sign-in with the new password. |
| Travel DNA onboarding and settings | GET /me/preferences, PUT /me/preferences | Read or replace saved travel defaults for the authenticated account. |
| Signed-in navigation | GET /me, POST /auth/logout | Restore account state on page refresh. Sign-out invalidates the server-side session and clears the cookie. |

## User journeys

- **New user:** Sign up → verify email → save or skip Travel DNA → open the planner. If the combined Stitch screen collects preferences before verification, keep them as a UI draft and save them after the account is verified.
- **Returning user:** Sign in → restore account and preferences → open the planner or return to the requested TripBuddy page. Accept only validated internal redirect paths.
- **Forgotten password:** Request reset → open email link → set new password → sign in again. Show a way to request a fresh link when the supplied link expires.
- **Settings:** Open signed-in account settings → edit profile, edit Travel DNA, or change password. Show pending, success, validation, and retry states for each form.

## PostgreSQL data model

| Record | Minimum fields and constraints |
|---|---|
| users | Stable user ID, display name, normalized email with a unique constraint, password hash, optional phone, email verification timestamp, terms version and acceptance timestamp, creation timestamp. |
| sessions | Session token digest, user ID, expiry, and revocation timestamp. |
| auth_challenges | User ID, purpose (email verification or password reset), protected code or token digest, expiry, attempt count where applicable, and consumed timestamp. |
| travel_preferences | Unique user ID, interests, dietary preference, sightseeing pace, stay type, usual travel group, and updated timestamp. |
| notification_preferences | User ID and independent notification choices, if those controls are enabled. |

Use transactions to consume a challenge and apply its associated account update. For password changes and resets, revoke sessions in the same transaction as the credential update. Use the authenticated session's user ID for profile, preferences, and trip ownership checks.

## Travel DNA and planner behavior

- Store interests as a list. If the onboarding form keeps the Stitch rule requiring at least two interests, enforce it on save while still allowing users to skip the entire step.
- Validate selectable values for diet, pace, stay type, and travel group on the backend. Allow users to update their defaults from settings.
- Build the planner request from explicit trip inputs first. Fill applicable gaps with saved preferences.
- Example: “Plan seven days in Ooty for two people under ₹50,000” uses two travellers and the stated budget. The planner can still apply saved dietary and sightseeing preferences.

## Session and recovery requirements

Use an opaque server-side session ID in a Secure, HttpOnly cookie. Configure SameSite and CSRF protection for the deployment. Hash passwords with a maintained password-hashing library using Argon2id. Rate-limit sign-in, code verification, resend, and password reset requests. Give codes and reset links a short expiry and enforce single use. Keep passwords, codes, reset tokens, and session IDs out of logs.

References: [OWASP Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) · [Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) · [Forgot Password](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html)

## Build order and acceptance criteria

1. **Accounts and sessions.** Enforce unique email on registration. A verified user can sign in, refresh, and sign out. Signed-out or expired sessions cannot access My Trips or settings. One user cannot read another user's trips or preferences.
2. **Verification and recovery.** A new user can verify an email and continue to onboarding. Expired, reused, or superseded challenges fail. Reset requests show a generic confirmation. After a password reset or change, the old password and previous sessions fail.
3. **Travel DNA.** A user can save, skip, and edit preferences. Saved preferences persist after signing out and back in. Explicit trip inputs override saved defaults.
4. **Optional Stitch integrations.** Add Google and Apple sign-in, WhatsApp notifications, and the ₹500 welcome credit as separate features. Keep their controls hidden until the corresponding flows work end to end.

**V1 milestone:** Sign up → verify email → save or skip Travel DNA → reach the planner → sign out → sign back in and recover the saved preferences.
