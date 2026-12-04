package db

import _ "embed"

//go:embed sql/accounts.sql
var accountsSQL string

var (
	InsertAccountDetails = getQuery(accountsSQL, "INSERT_ACCOUNT_DETAILS")
	UpdateEmailDetails   = getQuery(accountsSQL, "UPDATE_EMAIL_VERIFIED")
	IsEmailVerified      = getQuery(accountsSQL, "IS_EMAIL_VERIFIED")
)
