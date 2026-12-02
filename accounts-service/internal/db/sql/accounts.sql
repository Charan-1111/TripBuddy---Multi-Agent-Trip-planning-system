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