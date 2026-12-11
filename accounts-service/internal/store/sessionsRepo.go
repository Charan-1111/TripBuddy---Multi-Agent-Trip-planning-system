package store

import (
	"context"
	"errors"
	"fmt"
	"time"
	"tribuddy-accounts-service/internal/db"

	"github.com/jackc/pgx/v5"
)

var ErrSessionNotFound = errors.New("session not found")

type SessionsRepo interface {
	StoreSession(ctx context.Context, sessionId, userId, tokenDigest string, expiresAt time.Time) error
	CheckSessionActivity(ctx context.Context, sid string) (string, string, time.Time, *time.Time, error)
	StoreNewSession(ctx context.Context, sessionId, userId, tokenDigest string, expiresAt time.Time) error
	StoreAuthChallenge(ctx context.Context, id, userID, purpose, codeDigest string, createdAt, expiresAt time.Time) error
}

func (store *Store) StoreSession(ctx context.Context, sessionId, userId, tokenDigest string, expiresAt time.Time) error {
	if store.db == nil {
		return fmt.Errorf("database connection is not initialized")
	}
	if sessionId == "" {
		return fmt.Errorf("session ID is required")
	}
	if userId == "" {
		return fmt.Errorf("user ID is required")
	}
	if tokenDigest == "" {
		return fmt.Errorf("token digest is required")
	}

	txn, err := store.db.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin session storage transaction: %w", err)
	}
	defer txn.Rollback(ctx)

	_, err = txn.Exec(ctx, db.StoreSession, sessionId, userId, tokenDigest, expiresAt)
	if err != nil {
		return fmt.Errorf("store session: %w", err)
	}
	if err := txn.Commit(ctx); err != nil {
		return fmt.Errorf("commit session storage: %w", err)
	}
	return nil
}

func (store *Store) CheckSessionActivity(ctx context.Context, sid string) (string, string, time.Time, *time.Time, error) {
	if store.db == nil {
		return "", "", time.Time{}, nil, fmt.Errorf("database connection is not initialized")
	}
	if sid == "" {
		return "", "", time.Time{}, nil, fmt.Errorf("session ID is required")
	}

	var userId string
	var tokenDigest string
	var expiresAt time.Time
	var revokedAt *time.Time

	err := store.db.QueryRow(ctx, db.CheckSessionActivity, sid).Scan(&userId, &tokenDigest, &expiresAt, &revokedAt)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return "", "", time.Time{}, nil, ErrSessionNotFound
		}
		return "", "", time.Time{}, nil, fmt.Errorf("check session activity: %w", err)
	}

	return userId, tokenDigest, expiresAt, revokedAt, nil
}

func (store *Store) StoreNewSession(ctx context.Context, sessionId, userId, tokenDigest string, expiresAt time.Time) error {
	if store.db == nil {
		return fmt.Errorf("database connection is not initialized")
	}
	if sessionId == "" {
		return fmt.Errorf("session ID is required")
	}
	if userId == "" {
		return fmt.Errorf("user ID is required")
	}
	if tokenDigest == "" {
		return fmt.Errorf("token digest is required")
	}

	txn, err := store.db.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin session rotation transaction: %w", err)
	}
	defer txn.Rollback(ctx)

	result, err := txn.Exec(ctx, db.RevokeCurrentActiveSession, time.Now(), sessionId, userId)
	if err != nil {
		return fmt.Errorf("revoke current session: %w", err)
	}
	if result.RowsAffected() == 0 {
		return ErrSessionNotFound
	}

	_, err = txn.Exec(ctx, db.StoreSession, sessionId, userId, tokenDigest, expiresAt)
	if err != nil {
		return fmt.Errorf("store rotated session: %w", err)
	}
	if err := txn.Commit(ctx); err != nil {
		return fmt.Errorf("commit session rotation: %w", err)
	}
	return nil
}

func (store *Store) StoreAuthChallenge(ctx context.Context, id, userID, purpose, codeDigest string, createdAt, expiresAt time.Time) error {
	if store.db == nil {
		return fmt.Errorf("database connection is not initialized")
	}
	if id == "" {
		return fmt.Errorf("challenge ID is required")
	}
	if userID == "" {
		return fmt.Errorf("user ID is required")
	}
	if purpose == "" {
		return fmt.Errorf("challenge purpose is required")
	}
	if codeDigest == "" {
		return fmt.Errorf("challenge code digest is required")
	}
	if createdAt.IsZero() {
		return fmt.Errorf("challenge created time is required")
	}
	if expiresAt.IsZero() {
		return fmt.Errorf("challenge expiry time is required")
	}
	if !expiresAt.After(createdAt) {
		return fmt.Errorf("challenge expiry time must be after created time")
	}

	txn, err := store.db.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin auth challenge storage transaction: %w", err)
	}
	defer txn.Rollback(ctx)

	_, err = txn.Exec(ctx, db.StoreAuthChallenge, id, userID, purpose, codeDigest, createdAt, expiresAt)
	if err != nil {
		return fmt.Errorf("store auth challenge: %w", err)
	}

	if err := txn.Commit(ctx); err != nil {
		return fmt.Errorf("commit auth challenge storage: %w", err)
	}
	return nil
}
