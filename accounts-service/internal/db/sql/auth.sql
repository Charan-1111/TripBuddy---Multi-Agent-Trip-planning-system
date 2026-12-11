-- name : INSERT_ACCOUNT_DETAILS

INSERT INTO accounts(
    user_id,
    name,
    email,
    password,
    terms_accepted,
    mobile_number
) VALUES (
    $1,
    $2,
    $3,
    $4,
    $5,
    NULLIF($6, '')
)

-- name : UPDATE_EMAIL_VERIFIED
UPDATE accounts
SET email_verified = TRUE,
    email_verified_at = $1
WHERE email = $2

-- name : IS_EMAIL_VERIFIED
SELECT email_verified, password
FROM accounts
WHERE email = $1

-- name : GET_USER_ID_BY_EMAIL
SELECT user_id
FROM accounts
WHERE email = $1

-- name : UPDATE_PASSWORD
UPDATE accounts
SET password = $2
WHERE email = $1
    AND email_verified = TRUE

-- name : STORE_AUTH_CHALLENGE
INSERT INTO auth_challenge(
    id, 
    user_id, 
    purpose, 
    code_digest, 
    created_at, 
    expires_at
) VALUES (
    $1, 
    $2, 
    $3, 
    $4, 
    $5, 
    $6
)