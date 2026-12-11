# TripBuddy Accounts Service

A Go service for TripBuddy account registration, email verification, login, password reset, logout, and account profile management.

## Features

- Sign up with name, email, password, terms acceptance, and optional mobile number
- bcrypt password hashing
- Six-digit email verification codes stored in Redis with a 10-minute expiry
- Gmail delivery for verification emails
- JWT access and refresh tokens
- Verified-account login
- Password reset using the current password
- Authenticated account detail retrieval and updates
- Travel preference storage
- PostgreSQL schema initialization

> Current implementation status: sign-up, verification, login, password reset, account details, and refresh-token storage are implemented. Logout and forgot-password flows are placeholders or remain to be completed.

## Technology

| Area | Technology |
| --- | --- |
| API | Go and Fiber |
| Database | PostgreSQL with pgx |
| Cache and OTP storage | Redis |
| Password hashing | bcrypt |
| Authentication | HMAC JWT access and refresh tokens |
| Email | Gmail API with OAuth 2.0 |
| Containerization | Docker and multi-stage Alpine images |

## API routes

| Method | Path | Authentication | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/signup` | No | Create an account and send an email verification OTP. |
| `POST` | `/auth/verify/email` | No | Verify an email using an OTP. |
| `POST` | `/auth/resendOtp` | Yes | Resend a verification OTP. |
| `POST` | `/auth/login` | No | Log in and receive an access token plus refresh cookie. |
| `POST` | `/auth/reset/password` | No | Replace a password after verifying the current password. |
| `POST` | `/auth/logout` | Yes | Logout route; implementation is pending. |
| `GET` | `/account/user/details` | Bearer token | Retrieve the authenticated user's profile and travel preferences. |
| `PATCH` | `/account/user/details` | Bearer token | Update profile details and travel preferences. |

The service listens on port `8000`.

## Environment variables

Create `accounts-service/.env` for local development:

```dotenv
DB_URL=postgresql://username:password@localhost:5432/tripbuddy
REDIS_URL=redis://localhost:6379
JWT_SECRET=replace_with_a_long_random_secret
OTP_SECRET=replace_with_a_long_random_secret

SENDER_EMAIL=your-address@gmail.com
GMAIL_CLIENT_ID=your-google-client-id
GMAIL_CLIENT_SECRET=your-google-client-secret
GMAIL_REFRESH_TOKEN=your-google-refresh-token
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `DB_URL` | Yes | PostgreSQL connection string. |
| `REDIS_URL` | Yes | Redis connection URL used for OTPs and refresh token hashes. |
| `JWT_SECRET` | Yes | Secret used to sign and verify HS256 JWT tokens. |
| `OTP_SECRET` | Yes for email verification | Secret used to HMAC-sign OTPs before they are stored in Redis. |
| `SENDER_EMAIL` | Yes for email verification | Gmail sender address. |
| `GMAIL_CLIENT_ID` | Yes for email verification | Google OAuth 2.0 client ID. |
| `GMAIL_CLIENT_SECRET` | Yes for email verification | Google OAuth 2.0 client secret. |
| `GMAIL_REFRESH_TOKEN` | Yes for email verification | Gmail OAuth 2.0 refresh token. |

PostgreSQL and Redis must be reachable before the service starts. Startup creates the required PostgreSQL tables.

## Run locally

Requirements:

- Go 1.27 or newer
- PostgreSQL
- Redis

From the repository root:

```bash
cd accounts-service
go mod download
go run ./cmd/api
```

The API starts at `http://localhost:8000`.

Run the test suite:

```bash
cd accounts-service
go test ./...
```

## Run with Docker

```bash
cd accounts-service
docker build -t tripbuddy-accounts .
docker run --rm --env-file .env -p 8000:8000 tripbuddy-accounts
```

The container does not provide PostgreSQL or Redis. Supply reachable `DB_URL` and `REDIS_URL` values in `.env`.

## Request examples

Sign up:

```bash
curl -X POST http://localhost:8000/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Trip Planner",
    "email": "traveler@example.com",
    "password": "a-secure-password",
    "isTermsAccepted": true,
    "mobileNum": ""
  }'
```

Verify email:

```bash
curl -X POST http://localhost:8000/auth/verify/email \
  -H "Content-Type: application/json" \
  -d '{
    "email": "traveler@example.com",
    "otp": "123456"
  }'
```

Login:

```bash
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "traveler@example.com",
    "password": "a-secure-password"
  }'
```

Use the returned `access_token` as a bearer token for account routes:

```bash
curl http://localhost:8000/account/user/details \
  -H "Authorization: Bearer <access_token>"
```

Postman collections and environment files are available in [`postman/`](./postman).

## Project structure

```text
accounts-service/
├── cmd/api/main.go          # Application entry point
├── internal/
│   ├── crypto/              # bcrypt password helpers
│   ├── db/                  # PostgreSQL queries and schema setup
│   ├── handlers/            # HTTP request handlers
│   ├── jwt/                 # JWT generation and verification
│   ├── logic/               # Authentication and account business logic
│   ├── mail/                # Gmail verification email delivery
│   ├── middleware/          # Bearer-token authentication
│   ├── models/              # Request and account models
│   ├── server/              # Fiber app and route registration
│   ├── store/               # PostgreSQL and Redis repositories
│   └── utils/               # OTP and user ID helpers
└── postman/                 # API examples
```

## Security notes

- Never commit `.env`, database credentials, JWT secrets, Gmail OAuth credentials, or refresh tokens.
- Use a strong, stable `JWT_SECRET` in deployed environments.
- bcrypt hashes are stored in PostgreSQL; plaintext passwords are not returned.
- Verification codes expire after 10 minutes and should be treated as sensitive credentials.
