package handlers

import (
	"errors"
	"strings"
	"tribuddy-accounts-service/internal/logic"
	"tribuddy-accounts-service/internal/models"
	"tribuddy-accounts-service/internal/store"

	"github.com/gofiber/fiber/v3"
)

func (h *Handler) Login(c fiber.Ctx) error {
	var requestBody models.LoginRequest
	if err := c.Bind().Body(&requestBody); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "Invalid login request",
		})
	}

	requestBody.Email = strings.TrimSpace(requestBody.Email)
	if requestBody.Email == "" || requestBody.Password == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "Email and password are required",
		})
	}

	accessToken, refreshToken, err := h.logic.Login(c.Context(), requestBody)
	switch {
	case errors.Is(err, logic.ErrInvalidLoginInput):
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "Email and password are required",
		})
	case errors.Is(err, logic.ErrInvalidCredentials):
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"message": "Invalid email or password",
		})
	case errors.Is(err, logic.ErrEmailNotVerified):
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
			"message": "Email is not verified",
		})
	case err != nil:
		h.log.Error().Err(err).Msg("login failed")
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"message": "Unable to log in",
		})
	default:
		cookie := &fiber.Cookie{
			Name:     "refresh_token",
			Value:    refreshToken,
			Path:     "/",
			HTTPOnly: true,
			Secure:   true,
			SameSite: "Lax",
		}
		c.Cookie(cookie)

		return c.Status(fiber.StatusOK).JSON(fiber.Map{
			"message":      "Login successful",
			"access_token": accessToken,
		})
	}
}

func (h *Handler) ResetPassword(c fiber.Ctx) error {
	var requestBody models.ResetPasswordRequest

	if err := c.Bind().Body(&requestBody); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "Invalid password reset request",
		})
	}

	requestBody.Email = strings.TrimSpace(requestBody.Email)
	if requestBody.Email == "" || requestBody.OldPassword == "" || requestBody.NewPassword == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "Email, old password, and new password are required",
		})
	}

	err := h.logic.ResetPassword(c.Context(), requestBody)
	switch {
	case errors.Is(err, logic.ErrInvalidResetPasswordInput):
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "Email, old password, and new password are required",
		})
	case errors.Is(err, logic.ErrInvalidCredentials):
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"message": "Invalid email or old password",
		})
	case errors.Is(err, logic.ErrEmailNotVerified):
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
			"message": "Email is not verified",
		})
	case err != nil:
		h.log.Error().Err(err).Msg("password reset failed")
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"message": "Unable to reset password",
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"message": "Password updated successfully",
	})
}

func (h *Handler) Logout(c fiber.Ctx) error {
	return nil
}

func (h *Handler) NewToken(c fiber.Ctx) error {
	sessionId, sessionIDOK := c.Locals("sessionId").(string)
	userId, userIDOK := c.Locals("userId").(string)
	if !sessionIDOK || !userIDOK || strings.TrimSpace(sessionId) == "" || strings.TrimSpace(userId) == "" {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"message": "Invalid or expired refresh token",
		})
	}

	accessToken, refreshToken, err := h.logic.NewToken(c.Context(), userId, sessionId)
	if errors.Is(err, store.ErrSessionNotFound) {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"message": "Invalid or expired refresh token",
		})
	}
	if err != nil {
		h.log.Error().Err(err).Msg("token refresh failed")
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"message": "Unable to refresh tokens",
		})
	}

	c.Cookie(&fiber.Cookie{
		Name:     "refresh_token",
		Value:    refreshToken,
		Path:     "/",
		HTTPOnly: true,
		Secure:   true,
		SameSite: "Lax",
	})

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"message":      "Tokens refreshed successfully",
		"access_token": accessToken,
	})
}
