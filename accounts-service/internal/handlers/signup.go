package handlers

import (
	"errors"
	"strings"

	"tribuddy-accounts-service/internal/models"
	"tribuddy-accounts-service/internal/logic"

	"github.com/gofiber/fiber/v3"
)

func (h *Handler) SignUp(c fiber.Ctx) error {
	var requestBody models.SignUpRequest

	if err := c.Bind().Body(&requestBody); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "Invalid signup request",
		})
	}

	requestBody.Name = strings.TrimSpace(requestBody.Name)
	requestBody.Email = strings.TrimSpace(requestBody.Email)

	if requestBody.Name == "" || requestBody.Email == "" || requestBody.Password == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "Name, email, and password are required",
		})
	}

	if !requestBody.IsTermsAccepted {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "Terms must be accepted",
		})
	}

	if err := h.logic.SignUp(c.Context(), &requestBody); err != nil {
		h.log.Error().Err(err).Msg("signup failed")
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"message": "Unable to send verification email",
		})
	}

	return c.Status(fiber.StatusAccepted).JSON(fiber.Map{
		"message": "Verification code sent",
	})
}

func (h *Handler) VerifyEmail(c fiber.Ctx) error {
	var (
		requestBody models.VerifyEmail
	)

	if err := c.Bind().Body(&requestBody); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "Invalid verification request",
		})
	}
	if requestBody.Email == "" || requestBody.Otp == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "Email and OTP are required",
		})
	}

	requestBody.Email = strings.TrimSpace(requestBody.Email)
	requestBody.Otp = strings.TrimSpace(requestBody.Otp)
	if requestBody.Email == "" || requestBody.Otp == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "Email and OTP are required",
		})
	}

	if err := h.logic.VerifyEmail(c.Context(), requestBody); err != nil {
		h.log.Error().Err(err).Msg("email verification failed")
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "Invalid or expired verification code",
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"message": "Email verified successfully",
	})
}

func (h *Handler) ResendOtp(c fiber.Ctx) error {
	var requestBody models.ResendOtp

	if err := c.Bind().Body(&requestBody); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "Invalid resend verification request",
		})
	}

	requestBody.Email = strings.TrimSpace(requestBody.Email)
	requestBody.Name = strings.TrimSpace(requestBody.Name)
	if requestBody.Email == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "Email is required",
		})
	}

	if err := h.logic.ResendOtp(c.Context(), &requestBody); err != nil {
		h.log.Error().Err(err).Msg("resend verification code failed")
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"message": "Unable to resend verification code",
		})
	}

	return c.Status(fiber.StatusAccepted).JSON(fiber.Map{
		"message": "Verification code sent",
	})
}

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

	err := h.logic.Login(c.Context(), requestBody)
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
		return c.Status(fiber.StatusOK).JSON(fiber.Map{
			"message": "Login successful",
		})
	}
}
