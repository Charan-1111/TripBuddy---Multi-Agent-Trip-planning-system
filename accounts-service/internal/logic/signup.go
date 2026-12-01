package logic

import (
	"fmt"
	"tribuddy-accounts-service/internal/mail"
	"tribuddy-accounts-service/internal/models"
	"tribuddy-accounts-service/internal/utils"
)

func (l *Logic) SignUp(requestBody models.SignUpRequest) error {
	// Generating the otp and sending it to the user's email address
	otp, err := utils.GenerateOTP(6)
	if err != nil {
		return fmt.Errorf("generate OTP: %w", err)
	}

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
