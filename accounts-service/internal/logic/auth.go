package logic

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"tribuddy-accounts-service/internal/models"
)

var ErrInvalidResetPasswordInput = errors.New("email, old password, and new password are required")

func (l *Logic) Login(ctx context.Context, requestBody models.LoginRequest) error {
	requestBody.Email = strings.TrimSpace(requestBody.Email)
	if requestBody.Email == "" || requestBody.Password == "" {
		return ErrInvalidLoginInput
	}

	emailVerified, found, err := l.store.VerifyCredentials(ctx, requestBody.Email, requestBody.Password)
	if err != nil {
		return fmt.Errorf("verify account credentials: %w", err)
	}
	if !found {
		return ErrInvalidCredentials
	}
	if !emailVerified {
		return ErrEmailNotVerified
	}

	return nil
}

func (l *Logic) ResetPassword(ctx context.Context, requestBody models.ResetPasswordRequest) error {
	requestBody.Email = strings.TrimSpace(requestBody.Email)
	if requestBody.Email == "" || requestBody.OldPassword == "" || requestBody.NewPassword == "" {
		return ErrInvalidResetPasswordInput
	}

	emailVerified, found, err := l.store.VerifyCredentials(ctx, requestBody.Email, requestBody.OldPassword)
	if err != nil {
		return fmt.Errorf("verify current password: %w", err)
	}
	if !found {
		return ErrInvalidCredentials
	}
	if !emailVerified {
		return ErrEmailNotVerified
	}

	updated, err := l.store.UpdatePassword(ctx, requestBody.Email, requestBody.OldPassword, requestBody.NewPassword)
	if err != nil {
		return fmt.Errorf("reset account password: %w", err)
	}
	if !updated {
		return ErrInvalidCredentials
	}

	return nil
}
