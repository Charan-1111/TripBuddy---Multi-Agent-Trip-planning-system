package logic

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"tribuddy-accounts-service/internal/crypto"
	"tribuddy-accounts-service/internal/models"
)

var ErrInvalidResetPasswordInput = errors.New("email, old password, and new password are required")

func (l *Logic) Login(ctx context.Context, requestBody models.LoginRequest) (string, string, error) {
	requestBody.Email = strings.TrimSpace(requestBody.Email)
	if requestBody.Email == "" || requestBody.Password == "" {
		return "", "", ErrInvalidLoginInput
	}

	emailVerified, passwordHash, found, err := l.store.VerifyCredentials(ctx, requestBody.Email, requestBody.Password)
	if err != nil {
		return "", "", fmt.Errorf("verify account credentials: %w", err)
	}
	if !found {
		return "", "", ErrInvalidCredentials
	}
	if !crypto.VerifyPassword(requestBody.Password, passwordHash) {
		return "", "", ErrInvalidCredentials
	}
	if !emailVerified {
		return "", "", ErrEmailNotVerified
	}

	userId, err := l.store.GetUserIdByEmail(ctx, requestBody.Email)
	if err != nil {
		return "", "", fmt.Errorf("fetch user ID: %w", err)
	}

	return l.generateTokens(ctx, userId)
}

func (l *Logic) ResetPassword(ctx context.Context, requestBody models.ResetPasswordRequest) error {
	requestBody.Email = strings.TrimSpace(requestBody.Email)
	if requestBody.Email == "" || requestBody.OldPassword == "" || requestBody.NewPassword == "" {
		return ErrInvalidResetPasswordInput
	}

	emailVerified, passwordHash, found, err := l.store.VerifyCredentials(ctx, requestBody.Email, requestBody.OldPassword)
	if err != nil {
		return fmt.Errorf("verify current password: %w", err)
	}
	if !found {
		return ErrInvalidCredentials
	}
	if !crypto.VerifyPassword(requestBody.OldPassword, passwordHash) {
		return ErrInvalidCredentials
	}
	if !emailVerified {
		return ErrEmailNotVerified
	}

	requestBody.NewPassword, err = crypto.HashPassword(requestBody.NewPassword)
	if err != nil {
		return fmt.Errorf("hash new password: %w", err)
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
