-- name : USER_DETAILS
SELECT
    a.user_id,
    a.name,
    a.email,
    COALESCE(a.mobile_number, '') AS mobile_number,
    COALESCE(tp.travel_preferences, '{}'::jsonb) AS travel_preferences
FROM accounts a
LEFT JOIN travel_preferences tp
    ON a.user_id = tp.user_id
WHERE a.user_id = $1;

-- name : UPDATE_USER_DETAILS
UPDATE accounts
SET name = $1,
    mobile_number = $2
WHERE user_id = $3;

-- name : UPDATE_USER_TRAVEL_PREFERENCES
INSERT INTO travel_preferences (user_id, travel_preferences)
VALUES ($2, $1)
ON CONFLICT (user_id) DO UPDATE
SET travel_preferences = EXCLUDED.travel_preferences;