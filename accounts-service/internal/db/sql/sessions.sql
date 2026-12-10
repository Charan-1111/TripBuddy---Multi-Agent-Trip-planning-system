-- name : STORE_SESSION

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

-- name : CHECK_SESSION_ACTIVITY
SELECT user_id, token_digest, expires_at, revoked_at 
FROM sessions
WHERE id = $1
    AND revoked_at IS NULL;

-- name : REVOKE_CURRENT_ACTIVE_SESSION
UPDATE sessions
SET revoked_at = $1
WHERE id = $2 
    AND user_id = $3
    AND revoked_at is NULL;