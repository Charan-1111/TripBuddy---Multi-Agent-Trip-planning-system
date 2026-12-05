package server

import (
	"tribuddy-accounts-service/internal/handlers"

	"github.com/gofiber/fiber/v3"
)

func (app *Application) Routes() *fiber.App {
	appServer := fiber.New()

	// Add the middleware

	apiGroup := appServer.Group("/auth")

	handler := handlers.NewHandler(app.log, app.store)

	apiGroup.Post("/signup", handler.SignUp)
	apiGroup.Post("/verify/email", handler.VerifyEmail)
	apiGroup.Post("/resendOtp", handler.ResendOtp)
	apiGroup.Post("/login", handler.Login)
	apiGroup.Post("/reset/password", handler.ResetPassword)
	apiGroup.Post("/logout", handler.Logout)

	account := appServer.Group("/account")
	account.Get("/user/details", handler.GetUserDetails)
	account.Patch("/user/details", handler.UpdateUserDetails)

	return appServer
}
