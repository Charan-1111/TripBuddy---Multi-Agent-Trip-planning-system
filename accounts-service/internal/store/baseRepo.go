package store

type StoreRepo interface {
	Creation
	SchemaRepo
	AuthRepo
	AccountsRepo
	SessionsRepo
	Redis
	RedisRepo
}
