-- name : INSERT_ACCOUNT_DETAILS

INSERT INTO accounts(
    name,
    email,
    password,
    terms_accepted
) VALUES (
    $1,
    $2,
    $3,
    $4
)

-- name : UPDATE_EMAIL_VERIFIED
UPDATE accounts
SET email_verified = TRUE,
    email_verified_at = $1
WHERE email = $2