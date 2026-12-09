package store

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
)

type RedisRepo interface {
	StoreOTP(ctx context.Context, email string, otp string) error
	FetchOtp(ctx context.Context, key string) (string, error)
	StoreToken(ctx context.Context, userId, tokenHash string) error
}

func (store *Store) StoreOTP(ctx context.Context, email string, otp string) error {
	if store.redis == nil {
		return fmt.Errorf("Redis connection is not initialized")
	}

	err := store.redis.Set(ctx, email, otp, 10*time.Minute).Err()
	if err != nil {
		return fmt.Errorf("store OTP in Redis: %w", err)
	}
	return nil
}

func (store *Store) FetchOtp(ctx context.Context, key string) (string, error) {
	if store.redis == nil {
		return "", fmt.Errorf("Redis connection is not initialized")
	}

	data, err := store.redis.Get(ctx, key).Result()
	if errors.Is(err, redis.Nil) {
		return "", fmt.Errorf("OTP not found")
	}

	if err != nil {
		return "", fmt.Errorf("fetch OTP from Redis: %w", err)
	}

	return data, nil
}

func (store *Store) StoreToken(ctx context.Context, sessionId, tokenHash string) error {
	if store.redis == nil {
		return fmt.Errorf("Redis connection is not initialized")
	}

	err := store.redis.Set(ctx, "session:"+sessionId, tokenHash, 168*time.Hour).Err()
	if err != nil {
		return fmt.Errorf("store token in Redis: %w", err)
	}

	return nil
}
