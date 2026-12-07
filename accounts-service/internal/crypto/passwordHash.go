package crypto

import "golang.org/x/crypto/bcrypt"

func HashPassword(password string) (string, error) {
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return "", err
	}

	return string(hash), nil
}

func VerifyPassword(password, storedHash string) bool {
	if len(password) > 72 {
		return false
	}

	return bcrypt.CompareHashAndPassword(
		[]byte(storedHash),
		[]byte(password),
	) == nil
}
