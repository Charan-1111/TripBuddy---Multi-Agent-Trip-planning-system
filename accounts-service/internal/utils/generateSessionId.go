package utils

import "github.com/google/uuid"

func GenerateSessionId() (string, error) {
	return uuid.NewV7()
}
