package store

import (
	"context"
	"errors"
	"fmt"
	"tribuddy-accounts-service/internal/db"
	"tribuddy-accounts-service/internal/models"

	"github.com/jackc/pgx/v5"
)

var ErrUserNotFound = errors.New("user not found")

type AccountsRepo interface {
	UserDetails(ctx context.Context, userID string) (models.User, error)
	UpdateUserDetails(ctx context.Context, user models.User) error
}

func (store *Store) UserDetails(ctx context.Context, userID string) (models.User, error) {
	if store.db == nil {
		return models.User{}, fmt.Errorf("database connection is not initialized")
	}

	var user models.User
	err := store.db.QueryRow(ctx, db.UserDetails, userID).Scan(
		&user.UserId,
		&user.Name,
		&user.Email,
		&user.MobileNumber,
		&user.TravelPreferences,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return models.User{}, ErrUserNotFound
		}
		return models.User{}, fmt.Errorf("fetch user details: %w", err)
	}

	return user, nil
}

func (store *Store) UpdateUserDetails(ctx context.Context, user models.User) error {
	if store.db == nil {
		return fmt.Errorf("database connection is not initialized")
	}
	if user.UserId == "" {
		return fmt.Errorf("user ID is required")
	}

	txn, err := store.db.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin user details update transaction: %w", err)
	}
	defer txn.Rollback(ctx)

	result, err := txn.Exec(ctx, db.UpdateUserDetails, user.Name, user.MobileNumber, user.UserId)
	if err != nil {
		return fmt.Errorf("update account details: %w", err)
	}
	if result.RowsAffected() == 0 {
		return ErrUserNotFound
	}

	_, err = txn.Exec(ctx, db.UpdateUserTravelPreferences, user.TravelPreferences, user.UserId)
	if err != nil {
		return fmt.Errorf("update travel preferences: %w", err)
	}

	if err := txn.Commit(ctx); err != nil {
		return fmt.Errorf("commit user details update: %w", err)
	}
	return nil
}
