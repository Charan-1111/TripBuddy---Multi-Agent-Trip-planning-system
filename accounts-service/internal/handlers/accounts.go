package handlers

import (
	"errors"
	"strings"

	"tribuddy-accounts-service/internal/logic"
	"tribuddy-accounts-service/internal/models"

	"github.com/gofiber/fiber/v3"
)

func authenticatedUserID(c fiber.Ctx) (string, error) {
	userID, ok := c.Locals("userId").(string)
	userID = strings.TrimSpace(userID)
	if !ok || userID == "" {
		return "", logic.ErrInvalidUserID
	}
	return userID, nil
}

func (h *Handler) GetUserDetails(c fiber.Ctx) error {
	userId, err := authenticatedUserID(c)
	if err != nil {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"message": "Authentication is required",
		})
	}

	user, err := h.logic.UserDetails(c.Context(), userId)
	switch {
	case errors.Is(err, logic.ErrInvalidUserID):
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "User ID is required",
		})
	case errors.Is(err, logic.ErrUserNotFound):
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"message": "User not found",
		})
	case err != nil:
		h.log.Error().Err(err).Msg("fetch user details failed")
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"message": "Unable to fetch user details",
		})
	default:
		return c.Status(fiber.StatusOK).JSON(user)
	}
}

func (h *Handler) UpdateUserDetails(c fiber.Ctx) error {
	var requestBody models.User

	if err := c.Bind().Body(&requestBody); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "Invalid user details request",
		})
	}

	userId, err := authenticatedUserID(c)
	if err != nil {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"message": "Authentication is required",
		})
	}
	requestBody.UserId = userId

	err = h.logic.UpdateUserDetails(c.Context(), requestBody)
	switch {
	case errors.Is(err, logic.ErrInvalidUserID):
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "User ID is required",
		})
	case errors.Is(err, logic.ErrUserNotFound):
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"message": "User not found",
		})
	case err != nil:
		h.log.Error().Err(err).Msg("update user details failed")
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"message": "Unable to update user details",
		})
	default:
		return c.Status(fiber.StatusOK).JSON(fiber.Map{
			"message": "User details updated successfully",
		})
	}
}
