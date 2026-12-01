package server

import (
	"tribuddy-accounts-service/internal/log"
	"tribuddy-accounts-service/internal/store"
)

type Application struct {
	log *log.Log
	store store.StoreRepo
}

func NewApplication() *Application {
	log := log.New()

	var store store.StoreRepo

	return &Application{
		log: log,
		store: store,
	}
}

func (app *Application) StartServer() {

}
