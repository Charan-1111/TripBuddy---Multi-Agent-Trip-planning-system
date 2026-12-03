package server

import (
	"context"
	"tribuddy-accounts-service/internal/log"
	"tribuddy-accounts-service/internal/store"
)

type Application struct {
	log   *log.Log
	store store.StoreRepo
}

func NewApplication() (*Application, error) {
	log := log.New()
	storeRepo := &store.Store{}

	return &Application{
		log:   log,
		store: storeRepo,
	}, nil
}

func (app *Application) StartServer() error {
	err := app.store.Initialize(context.Background())
	if err != nil {
		return err
	}

	if err := app.store.CreateSchemas(context.Background()); err != nil {
		return err
	}

	// if err := app.store.InitializeRedis(context.Background()); err != nil {
	// 	return err
	// }

	appServer := app.Routes()
	return appServer.Listen(":8000")
}
