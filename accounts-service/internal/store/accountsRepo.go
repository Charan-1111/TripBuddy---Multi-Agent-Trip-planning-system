package store

import (
	"context"
	"fmt"
	"time"
	"tribuddy-accounts-service/internal/db"
	"tribuddy-accounts-service/internal/models"
)

type AccountsRepo interface {
	InsertAccountDetails(ctx context.Context, accountDetails *models.SignUpRequest) error
	UpdateEmailDetials(ctx context.Context, email string) error
}

func (store *Store) InsertAccountDetails(ctx context.Context, accountDetails *models.SignUpRequest) error {
	if store.db == nil {
		return fmt.Errorf("database connection is not initialized")
	}

	txn, err := store.db.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin transaction: %w", err)
	}
	defer txn.Rollback(ctx)

	_, err = txn.Exec(ctx, db.InsertAccountDetails, accountDetails.Name, accountDetails.Email, accountDetails.Password, accountDetails.IsTermsAccepted)
	if err != nil {
		return fmt.Errorf("insert account details: %w", err)
	}

	return txn.Commit(ctx)
}

func (store *Store) UpdateEmailDetials(ctx context.Context, email string) error {
	if store.db == nil {
		return fmt.Errorf("database connection is not initialized")
	}

	txn, err := store.db.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin transaction: %w", err)
	}
	defer txn.Rollback(ctx)

	_, err = txn.Exec(ctx, db.UpdateEmailDetails, time.Now(), email)
	if err != nil {
		return fmt.Errorf("update email verification: %w", err)
	}

	return txn.Commit(ctx)
}
