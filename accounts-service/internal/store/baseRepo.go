package store

type StoreRepo interface {
	Creation
	SchemaRepo
	AccountsRepo
}
