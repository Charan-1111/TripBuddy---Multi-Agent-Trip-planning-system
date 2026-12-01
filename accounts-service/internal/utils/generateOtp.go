package utils

import (
	"crypto/rand"
	"fmt"
	"math/big"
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
