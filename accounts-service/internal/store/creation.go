package store

import (
	"context"
	"fmt"
	"os"
	"sync"

	"github.com/jackc/pgx/v5/pgxpool"
)

type Store struct {
	db   *pgxpool.Pool
	once sync.Once
}

type Creation interface {
	Initialize(ctx context.Context) error
}

func (store *Store) Initialize(ctx context.Context) error {
	dsn := os.Getenv("DB_URL")
	if dsn == "" {
		return fmt.Errorf("environment variable 'DB_URL' is not set")
	}

	var err error

	store.once.Do(func() {
		config, err := pgxpool.ParseConfig(dsn)
		if err != nil {
			err = fmt.Errorf("failed to parse database configuration: %w", err)
			return
		}

		pool, err := pgxpool.NewWithConfig(ctx, config)
		if err != nil {
			err = fmt.Errorf("failed to create database pool: %w", err)
			return
		}

		store.db = pool
	})
	return err
}
