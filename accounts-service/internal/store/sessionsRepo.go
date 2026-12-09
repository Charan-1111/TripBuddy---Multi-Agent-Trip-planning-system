package store

import (
	"context"
	"fmt"
	"time"
	"tribuddy-accounts-service/internal/db"
)

type SessionsRepo interface {
	StoreSession(ctx context.Context, sessionId, userId, tokenDigest string, expiresAt time.Time) error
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
