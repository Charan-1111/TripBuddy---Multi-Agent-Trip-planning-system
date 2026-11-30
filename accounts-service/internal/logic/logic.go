package logic

import "tribuddy-accounts-service/internal/log"

type Logic struct {
	log *log.Log
}

func NewLogic(log *log.Log) *Logic {
	return &Logic{
		log: log,
	}
}
