package db

import _ "embed"

//go:embed sql/accounts.sql
var accountsSQL string

var (
	UserDetails                 = getQuery(accountsSQL, "USER_DETAILS")
	UpdateUserDetails           = getQuery(accountsSQL, "UPDATE_USER_DETAILS")
	UpdateUserTravelPreferences = getQuery(accountsSQL, "UPDATE_USER_TRAVEL_PREFERENCES")
)
