package utils

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"math/big"
	"os"
)

func GenerateOTP(otpLength int) (string, error) {
	charSet := "0123456789"

	if otpLength <= 0 {
		return "", fmt.Errorf("invalid OTP length: %d", otpLength)
	}

	chars := []rune(charSet)

	result := make([]rune, otpLength)
	limit := big.NewInt(int64(len(chars)))

	for i := range result {
		index, err := rand.Int(rand.Reader, limit)
		if err != nil {
			return "", fmt.Errorf("generate random index: %w", err)
		}
		result[i] = chars[index.Int64()]
	}

	return string(result), nil
}

func SignOtp(otp string) (string, error) {
	secret := os.Getenv("OTP_SECRET")
	if secret == "" {
		return "", fmt.Errorf("OTP_SECRET environment variable is not set")
	}
	mac := hmac.New(sha256.New, []byte(secret))
	if _, err := mac.Write([]byte(otp)); err != nil {
		return "", fmt.Errorf("sign OTP: %w", err)
	}

	return hex.EncodeToString(mac.Sum(nil)), nil
}
