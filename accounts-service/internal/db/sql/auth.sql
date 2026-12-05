-- name : INSERT_ACCOUNT_DETAILS

INSERT INTO accounts(
    user_id
    name,
    email,
    password,
    terms_accepted
) VALUES (
    $1,
    $2,
    $3,
    $4,
    $5
)

-- name : UPDATE_EMAIL_VERIFIED
UPDATE accounts
SET email_verified = TRUE,
    email_verified_at = $1
WHERE email = $2

-- name : IS_EMAIL_VERIFIED
SELECT email_verified 
FROM accounts
WHERE email = $1
    AND password = $2

-- name : UPDATE_PASSWORD
UPDATE accounts
SET password = $3
WHERE email = $1
    AND password = $2
    AND email_verified = TRUE