package db

import (
	"fmt"
	"strings"
)

import _ "embed"

//go:embed sql/creation.sql
var creationSQL string

type CreationQuery struct {
	Name string
	SQL string
}

var CreationQueries = make([]CreationQuery, 0)


func getCreationQueries() ([]CreationQuery, error) {
	queries := make([]CreationQuery, 0)

	tablenames := []string{
		"ACCOUNT_CREATION",
	}

	for _, tableName := range tablenames {
		query, _ := getQuery(creationSQL, tableName)
		queries = append(queries, CreationQuery{
			Name: tableName,
			SQL:  query,
		})
	}

	return queries, nil
}


func getQuery(embeddedSQL, tableName string) (string, error) {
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
		return "", fmt.Errorf("query %q not found", tableName)
	}

	result := strings.TrimSpace(query.String())
	if result == "" {
		return "", fmt.Errorf("query %q is empty", tableName)
	}
	return result, nil
}
