package store

import (
	"context"
	"fmt"
	"time"
	"tribuddy-accounts-service/internal/db"
	"tribuddy-accounts-service/internal/models"

	"github.com/jackc/pgx/v5"
)

type AuthRepo interface {
	InsertAccountDetails(ctx context.Context, accountDetails *models.SignUpRequest) error
	UpdateEmailDetials(ctx context.Context, email string) error
	VerifyCredentials(ctx context.Context, email, password string) (verified bool, passwordHash string, found bool, err error)
	GetUserIdByEmail(ctx context.Context, email string) (string, error)
	UpdatePassword(ctx context.Context, email, oldPassword, newPassword string) (updated bool, err error)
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

	_, err = txn.Exec(ctx, db.InsertAccountDetails, accountDetails.UserId, accountDetails.Name, accountDetails.Email, accountDetails.Password, accountDetails.IsTermsAccepted, accountDetails.MobileNumber)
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

func (store *Store) VerifyCredentials(ctx context.Context, email, password string) (bool, string, bool, error) {
	if store.db == nil {
		return false, "", false, fmt.Errorf("database connection is not initialized")
	}

	var emailVerified bool
	var passwordHash string
	err := store.db.QueryRow(ctx, db.IsEmailVerified, email).Scan(&emailVerified, &passwordHash)
	if err != nil {
		if err == pgx.ErrNoRows {
			return false, "", false, nil
		}
		return false, "", false, fmt.Errorf("verify account credentials: %w", err)
	}

	return emailVerified, passwordHash, true, nil
}

func (store *Store) GetUserIdByEmail(ctx context.Context, email string) (string, error) {
	if store.db == nil {
		return "", fmt.Errorf("database connection is not initialized")
	}

	var userId string
	err := store.db.QueryRow(ctx, db.GetUserIdByEmail, email).Scan(&userId)
	if err != nil {
		if err == pgx.ErrNoRows {
			return "", ErrUserNotFound
		}
		return "", fmt.Errorf("fetch user ID: %w", err)
	}

	return userId, nil
}

func (store *Store) UpdatePassword(ctx context.Context, email, _ string, newPassword string) (bool, error) {
	if store.db == nil {
		return false, fmt.Errorf("database connection is not initialized")
	}

	result, err := store.db.Exec(ctx, db.UpdatePassword, email, newPassword)
	if err != nil {
		return false, fmt.Errorf("update account password: %w", err)
	}

	return result.RowsAffected() == 1, nil
}
