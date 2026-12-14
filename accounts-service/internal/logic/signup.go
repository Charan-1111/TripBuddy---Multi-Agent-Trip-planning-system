package logic

import (
	"context"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"errors"
	"fmt"
	"strings"
	"time"
	"tribuddy-accounts-service/internal/crypto"
	"tribuddy-accounts-service/internal/jwt"
	"tribuddy-accounts-service/internal/mail"
	"tribuddy-accounts-service/internal/models"
	"tribuddy-accounts-service/internal/utils"
	"uuid"
)

var (
	ErrInvalidSignUpInput      = errors.New("name, email, and password are required")
	ErrInvalidVerificationCode = errors.New("invalid or expired verification code")
	ErrInvalidVerifyEmailInput = errors.New("email and OTP are required")
	ErrInvalidLoginInput       = errors.New("email and password are required")
	ErrInvalidCredentials      = errors.New("invalid email or password")
	ErrEmailNotVerified        = errors.New("email is not verified")
)

func (l *Logic) SignUp(ctx context.Context, requestBody *models.SignUpRequest) error {
	if requestBody == nil {
		return ErrInvalidSignUpInput
	}

	requestBody.Name = strings.TrimSpace(requestBody.Name)
	requestBody.Email = strings.TrimSpace(requestBody.Email)
	if requestBody.Name == "" || requestBody.Email == "" || requestBody.Password == "" {
		return ErrInvalidSignUpInput
	}

	// Generating the otp and sending it to the user's email address
	otp, err := utils.GenerateOTP(6)
	if err != nil {
		return fmt.Errorf("generate OTP: %w", err)
	}

	requestBody.UserId = utils.GenerateUserId()
	challengeId := uuid.NewV7().String()

	// Hashing the password
	requestBody.Password, err = crypto.HashPassword(requestBody.Password)
	if err != nil {
		return fmt.Errorf("hash password: %w", err)
	}

	// storing the data into the persistent store along with otp in the redis only send the mail if this is done
	err = l.store.InsertAccountDetails(ctx, requestBody)
	if err != nil {
		return fmt.Errorf("insert account details: %w", err)
	}

	// Signing the code
	signedOtp, err := utils.SignOtp(otp)
	if err != nil {
		return fmt.Errorf("sign OTP: %w", err)
	}

	created := time.Now()
	expiry := created.Add(10 * time.Minute)

	// Storing the otp in the redis with a 10-minute expiration time
	err = l.store.StoreOTP(ctx, requestBody.Email, signedOtp)
	if err != nil {
		return fmt.Errorf("store OTP: %w", err)
	}

	// Storing the otp in the database as well
	err = l.store.StoreAuthChallenge(ctx, challengeId, requestBody.UserId, "signup", signedOtp, created, expiry)
	if err != nil {
		return fmt.Errorf("store auth challenge: %w", err)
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

func (l *Logic) VerifyEmail(ctx context.Context, requestBody models.VerifyEmail) (string, string, error) {
	email := strings.TrimSpace(requestBody.Email)
	otp := strings.TrimSpace(requestBody.Otp)
	if email == "" || otp == "" {
		return "", "", ErrInvalidVerifyEmailInput
	}

	storedOTP, err := l.store.FetchOtp(ctx, email)
	if err != nil {
		return "", "", fmt.Errorf("fetch verification OTP: %w", err)
	}

	signedOtp, err := utils.SignOtp(otp)
	if err != nil {
		return "", "", err
	}

	if subtle.ConstantTimeCompare([]byte(storedOTP), []byte(signedOtp)) != 1 {
		return "", "", ErrInvalidVerificationCode
	}

	updateCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()

	if err := l.store.UpdateEmailDetials(updateCtx, email); err != nil {
		return "", "", fmt.Errorf("update email verification: %w", err)
	}

	userId, err := l.store.GetUserIdByEmail(updateCtx, email)
	if err != nil {
		return "", "", fmt.Errorf("fetch user ID: %w", err)
	}

	return l.generateTokens(ctx, userId)
}

func (l *Logic) ResendOtp(ctx context.Context, requestBody *models.ResendOtp) error {
	// Generating the otp and sending it to the user's email address
	otp, err := utils.GenerateOTP(6)
	if err != nil {
		return fmt.Errorf("generate OTP: %w", err)
	}

	// Signing the code
	signedOtp, err := utils.SignOtp(otp)
	if err != nil {
		return fmt.Errorf("sign OTP: %w", err)
	}

	created := time.Now()
	expiry := created.Add(10 * time.Minute)

	// Storing the otp in the redis with a 10-minute expiration time
	err = l.store.StoreOTP(ctx, requestBody.Email, signedOtp)
	if err != nil {
		return fmt.Errorf("store OTP: %w", err)
	}

	// Storing the otp in the database as well, this should invalidate the old active otp
	err = l.store.StoreAuthChallenge(ctx, requestBody.Email, requestBody.Email, "resend", signedOtp, created, expiry)
	if err != nil {
		return fmt.Errorf("store auth challenge: %w", err)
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

func (l *Logic) generateTokens(ctx context.Context, userId string) (string, string, error) {
	sessionId, err := utils.GenerateSessionId()
	if err != nil {
		return "", "", fmt.Errorf("Generate session id error: %w", err)
	}

	now := time.Now()

	accessToken, err := jwt.GenerateToken(userId, 900, "access", sessionId, now)
	if err != nil {
		return "", "", fmt.Errorf("generate access token: %w", err)
	}

	refreshToken, err := jwt.GenerateToken(userId, 604800, "refresh", sessionId, now)
	if err != nil {
		return "", "", fmt.Errorf("generate refresh token: %w", err)
	}

	hashedBytes := sha256.Sum256([]byte(refreshToken))
	hashedString := hex.EncodeToString(hashedBytes[:])

	// Storing the refresh token inside redis
	if err := l.store.StoreToken(ctx, sessionId, hashedString); err != nil {
		return "", "", fmt.Errorf("store refresh token: %w", err)
	}

	expiresAt := now.Add(7 * 24 * time.Hour)
	if err := l.store.StoreSession(ctx, sessionId, userId, hashedString, expiresAt); err != nil {
		return "", "", fmt.Errorf("store session: %w", err)
	}

	return accessToken, refreshToken, nil
}
