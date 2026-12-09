-- name : ACCOUNT_CREATION
CREATE TABLE IF NOT EXISTS accounts (
    user_id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    email_verified_at TIMESTAMP,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    password VARCHAR(255) NOT NULL,
    terms_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    mobile_number VARCHAR(20),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
)

-- name : TRAVEL_PREFERENCES
CREATE TABLE IF NOT EXISTS travel_preferences (
    user_id VARCHAR(255) PRIMARY KEY,
    travel_preferences JSONB,
    CONSTRAINT fk_user_id
        FOREIGN KEY (user_id)
        REFERENCES accounts(user_id)
)

-- name : SESSIONS
CREATE TABLE IF NOT EXISTS sessions (
    id VARCHAR(100) PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    token_digest VARCHAR(500) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    revoked_at TIMESTAMP
)