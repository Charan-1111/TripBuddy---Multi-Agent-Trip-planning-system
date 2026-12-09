package jwt

import (
	"fmt"
	"os"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

type Jwt struct {
}

type CustomClaims struct {
	UserId   string `json:"user_id"`
	TokenUse string `json:"token_use"`
	Sid      string `json:"sid"`
	jwt.RegisteredClaims
}

func secretKey() ([]byte, error) {
	jwtSecretKey := os.Getenv("JWT_SECRET")
	if jwtSecretKey == "" {
		return nil, fmt.Errorf("JWT_SECRET is not set")
	}

	return []byte(jwtSecretKey), nil
}

func GenerateToken(user_id string, timeInSeconds int, tokenUse, sessionId string) (string, error) {
	key, err := secretKey()
	if err != nil {
		return "", err
	}

	now := time.Now()
	claims := CustomClaims{
		UserId:   user_id,
		TokenUse: tokenUse,
		Sid:      sessionId,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(now.Add(time.Duration(timeInSeconds) * time.Second)),
			IssuedAt:  jwt.NewNumericDate(now),
			Issuer:    "Tripbuddy",
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)

	return token.SignedString(key)
}

func VerifyToken(tokenString string) (*CustomClaims, error) {
	key, err := secretKey()
	if err != nil {
		return nil, err
	}

	token, err := jwt.ParseWithClaims(tokenString, &CustomClaims{}, func(token *jwt.Token) (any, error) {
		if token.Method.Alg() != jwt.SigningMethodHS256.Alg() {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		return key, nil
	}, jwt.WithIssuer("Tripbuddy"), jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}))
	if err != nil {
		return nil, fmt.Errorf("verify token: %w", err)
	}

	if claims, ok := token.Claims.(*CustomClaims); ok && token.Valid {
		return claims, nil
	}

	return nil, fmt.Errorf("invalid token")
}
