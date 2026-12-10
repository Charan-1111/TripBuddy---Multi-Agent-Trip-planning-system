package db

import (
	"fmt"
	"strings"

	_ "embed"
)

//go:embed sql/creation.sql
var creationSQL string

type CreationQuery struct {
	Name string
	SQL  string
}

var CreationQueries = mustGetCreationQueries()

func getCreationQueries() ([]CreationQuery, error) {
	queries := make([]CreationQuery, 0)

	tablenames := []string{
		"ACCOUNT_CREATION",
		"TRAVEL_PREFERENCES",
		"SESSIONS",
		"AUTH_CHALLENGE",
	}

	for _, tableName := range tablenames {
		query := getQuery(creationSQL, tableName)
		queries = append(queries, CreationQuery{
			Name: tableName,
			SQL:  query,
		})
	}

	return queries, nil
}

func mustGetCreationQueries() []CreationQuery {
	queries, err := getCreationQueries()
	if err != nil {
		panic(fmt.Sprintf("load database creation queries: %v", err))
	}
	return queries
}

func getQuery(embeddedSQL, tableName string) string {
	marker := "-- name : " + strings.TrimSpace(tableName)
	var query strings.Builder
	found := false

	for _, line := range strings.SplitAfter(embeddedSQL, "\n") {
		trimmedLine := strings.TrimSpace(line)
		if !found {
			if trimmedLine == marker {
				found = true
			}
			continue
		}

		if strings.HasPrefix(trimmedLine, "-- name :") {
			break
		}
		query.WriteString(line)
	}

	if !found {
		return ""
	}

	result := strings.TrimSpace(query.String())
	if result == "" {
		return ""
	}
	return result
}
