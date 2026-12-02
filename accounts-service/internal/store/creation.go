package store

import (
	"context"
	"fmt"
	"os"
	"sync"
	"tribuddy-accounts-service/internal/log"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

type Store struct {
	db        *pgxpool.Pool
	redis     *redis.Client
	log       *log.Log
	once      sync.Once
	redisOnce sync.Once
}

type Creation interface {
	Initialize(ctx context.Context) error
}

func (store *Store) Initialize(ctx context.Context) error {
	dsn := os.Getenv("DB_URL")
	if dsn == "" {
		return fmt.Errorf("environment variable 'DB_URL' is not set")
	}

	var initializeErr error

	store.once.Do(func() {
		config, err := pgxpool.ParseConfig(dsn)
		if err != nil {
			initializeErr = fmt.Errorf("failed to parse database configuration: %w", err)
			return
		}

		pool, err := pgxpool.NewWithConfig(ctx, config)
		if err != nil {
			initializeErr = fmt.Errorf("failed to create database pool: %w", err)
			return
		}

		store.db = pool
	})
	return initializeErr
}

func (store *Store) Ping(ctx context.Context) error {
	if store.db == nil {
		return fmt.Errorf("database connection is not initialized")
	}
	return store.db.Ping(ctx)
}

func (store *Store) Close() {
	if store.db != nil {
		store.db.Close()
	}
	store.CloseRedis()
}
