package db

import _ "embed"

//go:embed sql/sessions.sql
var sessionsSQL string

var (
	StoreSession = getQuery(sessionsSQL, "STORE_SESSION ")
)
