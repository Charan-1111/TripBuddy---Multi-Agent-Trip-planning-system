package db

import _ "embed"

//go:embed sql/auth.sql
var authSQL string

var (
	InsertAccountDetails = getQuery(authSQL, "INSERT_ACCOUNT_DETAILS")
	UpdateEmailDetails   = getQuery(authSQL, "UPDATE_EMAIL_VERIFIED")
	IsEmailVerified      = getQuery(authSQL, "IS_EMAIL_VERIFIED")
	GetUserIdByEmail     = getQuery(authSQL, "GET_USER_ID_BY_EMAIL")
	UpdatePassword       = getQuery(authSQL, "UPDATE_PASSWORD")
	StoreAuthChallenge   = getQuery(authSQL, "STORE_AUTH_CHALLENGE")
)
