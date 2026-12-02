package handlers

import (
	"strings"

	"tribuddy-accounts-service/internal/models"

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
