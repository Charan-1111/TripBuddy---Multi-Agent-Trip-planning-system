package handlers

import (
	"errors"

	"tribuddy-accounts-service/internal/logic"
	"tribuddy-accounts-service/internal/models"

	"github.com/gofiber/fiber/v3"
)

func (h *Handler) GetUserDetails(c fiber.Ctx) error {
	userId := c.Query("user_id")
	if userId == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"message": "User ID is required",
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

	err := h.logic.UpdateUserDetails(c.Context(), requestBody)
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
