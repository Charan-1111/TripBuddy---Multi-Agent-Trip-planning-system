package logic

import (
	"tribuddy-accounts-service/internal/log"
	"tribuddy-accounts-service/internal/store"
)

type Logic struct {
	log   *log.Log
	store store.StoreRepo
}

func NewLogic(log *log.Log, store store.StoreRepo) *Logic {
	return &Logic{
		log:   log,
		store: store,
	}
}
