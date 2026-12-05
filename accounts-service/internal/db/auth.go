package db

import _ "embed"

//go:embed sql/auth.sql
var authSQL string

var (
	InsertAccountDetails = getQuery(authSQL, "INSERT_ACCOUNT_DETAILS")
	UpdateEmailDetails   = getQuery(authSQL, "UPDATE_EMAIL_VERIFIED")
	IsEmailVerified      = getQuery(authSQL, "IS_EMAIL_VERIFIED")
	UpdatePassword       = getQuery(authSQL, "UPDATE_PASSWORD")
)
