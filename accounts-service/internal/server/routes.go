package server

import (
	"tribuddy-accounts-service/internal/handlers"
	"tribuddy-accounts-service/internal/middleware"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/cors"
	"github.com/gofiber/fiber/v3/middleware/recover"
)

func (app *Application) Routes() *fiber.App {
	appServer := fiber.New()

	appServer.Use(recover.New())
	appServer.Use(cors.New(cors.Config{
		AllowOrigins: []string{"*"},
		AllowMethods: []string{
			"GET",
			"POST",
			"HEAD",
			"PUT",
			"DELETE",
			"PATCH",
			"OPTIONS",
		},
		AllowHeaders: []string{
			"Origin",
			"Content-Type",
			"Accept",
			"Authorization",
		},
	}))

	apiGroup := appServer.Group("/auth")

	handler := handlers.NewHandler(app.log, app.store)
	accessAuth := middleware.AccessAuthMiddleware(app.store)

	apiGroup.Post("/signup", handler.SignUp)
	apiGroup.Post("/verify/email", handler.VerifyEmail)
	apiGroup.Post("/resendOtp", handler.ResendOtp)
	apiGroup.Post("/login", handler.Login)
	apiGroup.Post("/reset/password", accessAuth, handler.ResetPassword)
	apiGroup.Post("/logout", accessAuth, handler.Logout)
	apiGroup.Post("/newToken", middleware.RefreshAuthMiddleware(app.store), handler.NewToken)

	account := appServer.Group("/account")
	account.Use(accessAuth)
	account.Get("/user/details", handler.GetUserDetails)
	account.Patch("/user/details", handler.UpdateUserDetails)

	return appServer
}
