package handlers

import (
	"tribuddy-accounts-service/internal/models"

	"github.com/gofiber/fiber/v3"
)

func (h *Handler) SignUp(c fiber.Ctx) error {
	var (
		requestBody models.SignUpRequest
	)

	if err := c.Bind().Body(&requestBody); err != nil {
		// return statement
	}

	return nil
}
