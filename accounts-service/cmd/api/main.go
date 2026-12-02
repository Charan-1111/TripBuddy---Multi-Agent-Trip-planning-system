package main

import (
	"os"
	"tribuddy-accounts-service/internal/server"

	"github.com/joho/godotenv"
)

func main() {
	if err := godotenv.Load(); err != nil && !os.IsNotExist(err) {
		panic(err)
	}
	app, err := server.NewApplication()
	if err != nil {
		panic(err)
	}

	if err := app.StartServer(); err != nil {
		panic(err)
	}
}
