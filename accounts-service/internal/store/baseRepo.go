package store

type StoreRepo interface {
	Creation
	SchemaRepo
	AuthRepo
	AccountsRepo
	Redis
	RedisRepo
}
