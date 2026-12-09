package db

import _ "embed"

//go:embed sql/sessions.sql
var sessionsSQL string

var (
	InsertSession = getQuery(sessionsSQL, "INSERT_SESSION ")
)