-- name : INSERT_SESSION

INSERT INTO sessions (
    id,
    user_id,
    token_digest,
    expires_at
) VALUES (
    $1,
    $2,
    $3,
    $4
);