package store

import (
	"context"
	"fmt"
	"time"
)

type RedisRepo interface {
	StoreOTP(ctx context.Context, email string, otp string) error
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
