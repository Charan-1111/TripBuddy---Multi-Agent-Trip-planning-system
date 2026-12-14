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
    id VARCHAR(100),
    user_id VARCHAR(255) NOT NULL,
    token_digest VARCHAR(500) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    revoked_at TIMESTAMP
)

-- name : AUTH_CHALLENGE
CREATE TABLE IF NOT EXISTS auth_challenge (
    id UUID PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL REFERENCES accounts(user_id),
    purpose VARCHAR(50) NOT NULL,
    code_digest VARCHAR(255) NOT NULL,
    created_at TIMESTAMPZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMPZ NOT NULL,
    attempts_count INTEGER NOT NULL DEFAULT 0,
    max_attemps INTEGER NOT NULL DEFAULT 5,
    consumed_at TIMESTAMPZ,
    invalidated_at TIMESTAMPZ,
    CHECK(expires_at > created_at),
    CHECK(attempts_count >= 0),
    CHECK(max_attempts > 0)
);