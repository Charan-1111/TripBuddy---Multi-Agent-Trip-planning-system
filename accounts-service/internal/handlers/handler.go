package handlers

import (
	"tribuddy-accounts-service/internal/log"
	"tribuddy-accounts-service/internal/logic"
	"tribuddy-accounts-service/internal/store"
)

type Handler struct {
	log   *log.Log
	logic *logic.Logic
}

func NewHandler(log *log.Log, store store.StoreRepo) *Handler {
	logic := logic.NewLogic(log, store)
	
	return &Handler{
		log:   log,
		logic: logic,
	}
}
