package logic

import (
	"context"
	"fmt"
	"tribuddy-accounts-service/internal/mail"
	"tribuddy-accounts-service/internal/models"
	"tribuddy-accounts-service/internal/utils"
)

func (l *Logic) SignUp(ctx context.Context, requestBody *models.SignUpRequest) error {
	// Generating the otp and sending it to the user's email address
	otp, err := utils.GenerateOTP(6)
	if err != nil {
		return fmt.Errorf("generate OTP: %w", err)
	}

	// storing the data into the persistent store along with otp in the redis only send the mail if this is done
	err = l.store.InsertAccountDetails(ctx, requestBody)
	if err != nil {
		return fmt.Errorf("insert account details: %w", err)
	}

	// Storing the otp in the redis with a 10-minute expiration time
	err = l.store.StoreOTP(ctx, requestBody.Email, otp)

	// Sending the otp to the user's email address
	err = mail.SendVerificationEmail(requestBody.Email, mail.VerificationEmail{
		Name:          requestBody.Name,
		Code:          otp,
		ExpiryMinutes: 10,
	})
	if err != nil {
		return fmt.Errorf("send OTP email: %w", err)
	}
	return nil
}
