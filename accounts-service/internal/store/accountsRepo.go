package store

import (
	"context"
	"fmt"
	"tribuddy-accounts-service/internal/db"
	"tribuddy-accounts-service/internal/models"
)

type AccountsRepo interface {
	InsertAccountDetails(ctx context.Context, accountDetails *models.SignUpRequest) error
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
