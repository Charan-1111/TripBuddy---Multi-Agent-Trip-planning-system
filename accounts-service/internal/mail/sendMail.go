package mail

import (
	"fmt"
	"html"
	"os"
	"strings"

	"github.com/wneessen/go-mail"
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

func sendMail(to string, subject string, content string) error {
	sender := os.Getenv("SENDER_EMAIL")
	if sender == "" {
		return fmt.Errorf("SENDER_EMAIL is not configured")
	}
	password := os.Getenv("SENDER_PASSWORD")
	if password == "" {
		return fmt.Errorf("SENDER_PASSWORD is not configured")
	}

	m := mail.NewMsg()

	if err := m.From(sender); err != nil {
		return fmt.Errorf("set sender address: %w", err)
	}

	if err := m.To(to); err != nil {
		return fmt.Errorf("set recipient address: %w", err)
	}

	m.Subject(subject)
	m.SetBodyString(
		mail.TypeTextHTML,
		"<html><body>"+strings.ReplaceAll(html.EscapeString(content), "\n", "<br>")+"</body></html>",
	)

	// Creating SMTP Client
	c, err := mail.NewClient("smtp.gmail.com",
		mail.WithPort(587),
		mail.WithSMTPAuth(mail.SMTPAuthPlain),
		mail.WithUsername(sender),
		mail.WithPassword(password),
	)
	if err != nil {
		return fmt.Errorf("create SMTP client: %w", err)
	}

	// Delivering the mail
	if err := c.DialAndSend(m); err != nil {
		return fmt.Errorf("send email: %w", err)
	}

	return nil
}
