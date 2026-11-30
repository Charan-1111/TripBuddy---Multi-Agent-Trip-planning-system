package server

import "tribuddy-accounts-service/internal/log"

type Application struct {
	log *log.Log
}

func NewApplication() *Application {
	log := log.New()

	return &Application{
		log: log,
	}
}

func (app *Application) StartServer() {
	
}
