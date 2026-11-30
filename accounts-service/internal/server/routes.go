package server

import (
	"tribuddy-accounts-service/internal/handlers"

	"github.com/gofiber/fiber/v3"
)

func (app *Application) Routes() {
	appServer := fiber.New()

	// Add the middleware

	apiGroup := appServer.Group("/auth")

	handler := handlers.NewHandler(app.log)

	apiGroup.Post("/signup", handler.SignUp)
}
