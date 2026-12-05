package utils

import "uuid"

func GenerateUserId() string {
	return uuid.New().String()
}
