package handlers

import (
	"tribuddy-accounts-service/internal/log"
	"tribuddy-accounts-service/internal/store"
)

type Handler struct {
	log *log.Log
}

func NewHandler(log *log.Log, store store.StoreRepo) *Handler {
	return &Handler{
		log: log,
	}
}
