package logic

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"tribuddy-accounts-service/internal/models"
	"tribuddy-accounts-service/internal/store"
)

var ErrInvalidUserID = errors.New("user ID is required")
var ErrUserNotFound = store.ErrUserNotFound

func (l *Logic) UserDetails(ctx context.Context, userID string) (models.User, error) {
	userID = strings.TrimSpace(userID)
	if userID == "" {
		return models.User{}, ErrInvalidUserID
	}

	user, err := l.store.UserDetails(ctx, userID)
	if err != nil {
		return models.User{}, fmt.Errorf("get user details: %w", err)
	}

	return user, nil
}

func (l *Logic) UpdateUserDetails(ctx context.Context, user models.User) error {
	user.UserId = strings.TrimSpace(user.UserId)
	if user.UserId == "" {
		return ErrInvalidUserID
	}

	if err := l.store.UpdateUserDetails(ctx, user); err != nil {
		return fmt.Errorf("update user details: %w", err)
	}

	return nil
}
