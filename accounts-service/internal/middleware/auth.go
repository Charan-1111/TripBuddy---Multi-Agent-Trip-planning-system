package middleware

import (
	"context"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"errors"
	"strings"
	"time"
	"tribuddy-accounts-service/internal/jwt"
	"tribuddy-accounts-service/internal/store"

	"github.com/gofiber/fiber/v3"
)

const refreshTokenCookie = "refresh_token"

func AccessAuthMiddleware(sessionStore store.StoreRepo) fiber.Handler {
	return func(c fiber.Ctx) error {
		token := bearerToken(c.Get("Authorization"))
		if token == "" {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"message": "Authorization token is required",
			})
		}

		claims, err := jwt.VerifyToken(token)
		if err != nil || claims == nil || strings.TrimSpace(claims.TokenUse) != "access" {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"message": "Invalid or expired access token",
			})
		}

		active, err := checkSessionActivity(c.Context(), sessionStore, token, claims)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"message": "Unable to validate session",
			})
		}
		if !active {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"message": "Invalid or expired session",
			})
		}

		c.Locals("userId", strings.TrimSpace(claims.UserId))
		c.Locals("sessionId", strings.TrimSpace(claims.Sid))
		return c.Next()
	}
}

func RefreshAuthMiddleware(sessionStore store.StoreRepo) fiber.Handler {
	return func(c fiber.Ctx) error {
		token := strings.TrimSpace(c.Cookies(refreshTokenCookie))
		if token == "" {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"message": "Refresh token is required",
			})
		}

		claims, err := jwt.VerifyToken(token)
		if err != nil || claims == nil || strings.TrimSpace(claims.TokenUse) != "refresh" {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"message": "Invalid or expired refresh token",
			})
		}

		active, err := checkSessionActivity(c.Context(), sessionStore, token, claims)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"message": "Unable to validate session",
			})
		}
		if !active {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"message": "Invalid or expired session",
			})
		}

		c.Locals("userId", strings.TrimSpace(claims.UserId))
		c.Locals("sessionId", strings.TrimSpace(claims.Sid))
		return c.Next()
	}
}

func bearerToken(header string) string {
	token := strings.TrimSpace(header)
	if len(token) >= 7 && strings.EqualFold(token[:7], "Bearer ") {
		return strings.TrimSpace(token[7:])
	}
	return token
}

func checkSessionActivity(ctx context.Context, sessionStore store.StoreRepo, token string, claims *jwt.CustomClaims) (bool, error) {
	if claims == nil {
		return false, nil
	}

	userID := strings.TrimSpace(claims.UserId)
	sessionID := strings.TrimSpace(claims.Sid)
	tokenUse := strings.TrimSpace(claims.TokenUse)
	if userID == "" || sessionID == "" {
		return false, nil
	}

	sessionUserID, tokenDigest, expiresAt, revokedAt, err := sessionStore.CheckSessionActivity(ctx, sessionID)
	if errors.Is(err, store.ErrSessionNotFound) {
		return false, nil
	}
	if err != nil {
		return false, err
	}

	if strings.TrimSpace(sessionUserID) != userID || !time.Now().Before(expiresAt) || revokedAt != nil {
		return false, nil
	}

	switch tokenUse {
	case "access":
		return true, nil
	case "refresh":
		digest := sha256.Sum256([]byte(token))
		presentedDigest := hex.EncodeToString(digest[:])
		return subtle.ConstantTimeCompare([]byte(tokenDigest), []byte(presentedDigest)) == 1, nil
	default:
		return false, nil
	}
}
