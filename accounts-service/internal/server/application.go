package server

import (
	"tribuddy-accounts-service/internal/log"
	"tribuddy-accounts-service/internal/store"
)

type Application struct {
	log   *log.Log
	store store.StoreRepo
}

func NewApplication() (*Application, error) {

	log := log.New()

	var store store.StoreRepo

	return &Application{
		log:   log,
		store: store,
	}, nil
}

func (app *Application) StartServer() {
	appServer := app.Routes()
	appServer.Listen(":8000")
}
 