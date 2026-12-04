package logic

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"
	"tribuddy-accounts-service/internal/mail"
	"tribuddy-accounts-service/internal/models"
	"tribuddy-accounts-service/internal/utils"
)

var (
	ErrInvalidVerificationCode = errors.New("invalid or expired verification code")
	ErrInvalidVerifyEmailInput = errors.New("email and OTP are required")
	ErrInvalidLoginInput       = errors.New("email and password are required")
	ErrInvalidCredentials      = errors.New("invalid email or password")
	ErrEmailNotVerified        = errors.New("email is not verified")
)

func (l *Logic) SignUp(ctx context.Context, requestBody *models.SignUpRequest) error {
	// Generating the otp and sending it to the user's email address
	otp, err := utils.GenerateOTP(6)
	if err != nil {
		return fmt.Errorf("generate OTP: %w", err)
	}

	// storing the data into the persistent store along with otp in the redis only send the mail if this is done
	err = l.store.InsertAccountDetails(ctx, requestBody)
	if err != nil {
		return fmt.Errorf("insert account details: %w", err)
	}

	// Storing the otp in the redis with a 10-minute expiration time
	err = l.store.StoreOTP(ctx, requestBody.Email, otp)
	if err != nil {
		return fmt.Errorf("store OTP: %w", err)
	}

	// Sending the otp to the user's email address
	err = mail.SendVerificationEmail(requestBody.Email, mail.VerificationEmail{
		Name:          requestBody.Name,
		Code:          otp,
		ExpiryMinutes: 10,
	})
	if err != nil {
		return fmt.Errorf("send OTP email: %w", err)
	}

	return nil
}

func (l *Logic) VerifyEmail(ctx context.Context, requestBody models.VerifyEmail) error {
	email := requestBody.Email
	otp := requestBody.Otp
	if email == "" || otp == "" {
		return ErrInvalidVerifyEmailInput
	}

	storedOTP, err := l.store.FetchOtp(ctx, email)
	if err != nil {
		return fmt.Errorf("fetch verification OTP: %w", err)
	}

	if otp != storedOTP {
		return ErrInvalidVerificationCode
	}

	updateCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()

	if err := l.store.UpdateEmailDetials(updateCtx, email); err != nil {
		return fmt.Errorf("update email verification: %w", err)
	}

	return nil
}

func (l *Logic) ResendOtp(ctx context.Context, requestBody *models.ResendOtp) error {
	// Generating the otp and sending it to the user's email address
	otp, err := utils.GenerateOTP(6)
	if err != nil {
		return fmt.Errorf("generate OTP: %w", err)
	}

	// Storing the otp in the redis with a 10-minute expiration time
	err = l.store.StoreOTP(ctx, requestBody.Email, otp)
	if err != nil {
		return fmt.Errorf("store OTP: %w", err)
	}

	// Sending the otp to the user's email address
	err = mail.SendVerificationEmail(requestBody.Email, mail.VerificationEmail{
		Name:          requestBody.Name,
		Code:          otp,
		ExpiryMinutes: 10,
	})
	if err != nil {
		return fmt.Errorf("send OTP email: %w", err)
	}
	return nil
}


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