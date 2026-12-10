package db

import _ "embed"

//go:embed sql/sessions.sql
var sessionsSQL string

var (
	StoreSession               = getQuery(sessionsSQL, "STORE_SESSION ")
	CheckSessionActivity       = getQuery(sessionsSQL, "CHECK_SESSION_ACTIVITY")
	RevokeCurrentActiveSession = getQuery(sessionsSQL, "REVOKE_CURRENT_ACTIVE_SESSION")
)
