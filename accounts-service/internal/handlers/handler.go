package handlers

import "tribuddy-accounts-service/internal/log"

type Handler struct {
	log *log.Log
}

func NewHandler(log *log.Log) *Handler {
	return &Handler{
		log: log,
	}
}
