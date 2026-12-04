package store

import (
	"context"
	"fmt"
	"os"

	"github.com/redis/go-redis/v9"
)

type Redis interface {
	InitializeRedis(ctx context.Context) error
	PingRedis(ctx context.Context) error
	CloseRedis()
}

func (store *Store) InitializeRedis(ctx context.Context) error {
	redisURL := os.Getenv("REDIS_URL")
	if redisURL == "" {
		return fmt.Errorf("environment variable 'REDIS_URL' is not set")
	}

	var initializeErr error

	store.redisOnce.Do(func() {
		options, err := redis.ParseURL(redisURL)
		if err != nil {
			initializeErr = fmt.Errorf("failed to parse Redis configuration: %w", err)
			return
		}

		client := redis.NewClient(options)
		if err := client.Ping(ctx).Err(); err != nil {
			client.Close()
			initializeErr = fmt.Errorf("failed to connect to Redis: %w", err)
			return
		}

		store.redis = client
	})

	return initializeErr
}

func (store *Store) PingRedis(ctx context.Context) error {
	if store.redis == nil {
		return fmt.Errorf("Redis connection is not initialized")
	}

	if err := store.redis.Ping(ctx).Err(); err != nil {
		return fmt.Errorf("ping Redis: %w", err)
	}
	return nil
}

func (store *Store) CloseRedis() {
	if store.redis != nil {
		_ = store.redis.Close()
		store.redis = nil
	}
}
