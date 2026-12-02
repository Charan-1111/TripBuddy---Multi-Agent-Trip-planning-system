package store

import (
	"context"
	"fmt"

	"tribuddy-accounts-service/internal/db"
)

type SchemaRepo interface {
	CreateSchemas(ctx context.Context) error
}

func (store *Store) CreateSchemas(ctx context.Context) error {
	if store.db == nil {
		return fmt.Errorf("database connection is not initialized")
	}

	tx, err := store.db.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin schema creation transaction: %w", err)
	}
	defer tx.Rollback(ctx)

	for _, query := range db.CreationQueries {
		_, err := tx.Exec(ctx, query.SQL)
		if err != nil {
			return fmt.Errorf("create schema %q: %w", query.Name, err)
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit schema creation transaction: %w", err)
	}

	return nil
}
