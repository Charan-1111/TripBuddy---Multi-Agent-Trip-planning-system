package mail

import (
	"context"
	"encoding/base64"
	"fmt"
	"os"
	"strings"
	"time"
	"unicode/utf8"

	stdmail "net/mail"

	"golang.org/x/oauth2"
	"golang.org/x/oauth2/google"
	"google.golang.org/api/gmail/v1"
	"google.golang.org/api/option"
)

type VerificationEmail struct {
	Name          string
	Code          string
	ExpiryMinutes int
}

func SendVerificationEmail(to string, email VerificationEmail) error {
	name := strings.TrimSpace(email.Name)
	if name == "" {
		name = "there"
	}
	code := strings.TrimSpace(email.Code)
	if code == "" {
		return fmt.Errorf("verification code is required")
	}
	if email.ExpiryMinutes <= 0 {
		return fmt.Errorf("verification expiry must be greater than zero")
	}

	code = "otp : " + code

	content := fmt.Sprintf(
		"Hi %s,\n\n"+
			"Thanks for signing up for TripBuddy! Enter this verification code on the verification screen to finish creating your account.\n\n"+
			"%s\n\n"+
			"This code expires in %d minutes. Please keep it private.\n\n"+
			"If you didn’t sign up for TripBuddy, you can ignore this email.\n\n"+
			"The TripBuddy Team",
		name,
		code,
		email.ExpiryMinutes,
	)

	return sendMail(to, "Verify your TripBuddy email", content)
}

func SendMail(to string, content string) error {
	return sendMail(to, "Welcome to Tribuddy!", content)
}

func sendMail(to, subject, content string) error {
	sender := os.Getenv("SENDER_EMAIL")
	clientId := os.Getenv("GMAIL_CLIENT_ID")
	clientSecret := os.Getenv("GMAIL_CLIENT_SECRET")
	refreshToken := os.Getenv("GMAIL_REFRESH_TOKEN")

	if sender == "" || clientId == "" || clientSecret == "" || refreshToken == "" {
		return fmt.Errorf("Gmail sender or OAuth credentials are missing")
	}

	recipient, err := stdmail.ParseAddress(to)
	if err != nil {
		return fmt.Errorf("invalid recipient email address: %w", err)
	}

	if strings.ContainsAny(subject, "\r\n") || !utf8.ValidString(subject) {
		return fmt.Errorf("invalid email subject")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	config := oauth2.Config{
		ClientID:     clientId,
		ClientSecret: clientSecret,
		Endpoint:     google.Endpoint,
		Scopes:       []string{gmail.GmailSendScope},
	}

	tokenSource := config.TokenSource(ctx, &oauth2.Token{
		RefreshToken: refreshToken,
	})

	service, err := gmail.NewService(ctx, option.WithTokenSource(tokenSource))
	if err != nil {
		return fmt.Errorf("create Gmail service: %w", err)
	}

	from := (&stdmail.Address{Name: "TripBuddy", Address: sender}).String()
	body := strings.ReplaceAll(strings.ReplaceAll(content, "\r\n", "\n"), "\n", "\r\n")

	message := fmt.Sprintf(
		"From: %s\r\nTo: %s\r\nSubject: %s\r\n"+
			"MIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\n"+
			"Content-Transfer-Encoding: 8bit\r\n\r\n%s",
		from, recipient.String(), subject, body,
	)

	_, err = service.Users.Messages.Send("me", &gmail.Message{
		Raw: base64.RawURLEncoding.EncodeToString([]byte(message)),
	}).Context(ctx).Do()
	if err != nil {
		return fmt.Errorf("send Gmail message: %w", err)
	}
	return nil
}
