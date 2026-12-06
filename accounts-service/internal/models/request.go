package models

type SignUpRequest struct {
	Name               string   `json:"name"`
	Email              string   `json:"email"`
	Password           string   `json:"password"`
	IsTermsAccepted    bool     `json:"isTermsAccepted"`
	MobileNumber       string   `json:"mobileNum"`
	NotificationsOptIn []string `json:"notificationsOptIn"`
	UserId             string
}

type VerifyEmail struct {
	UserId string `json:"user_id"`
	Email  string `json:"email"`
	Otp    string `json:"otp"`
}

type ResendOtp struct {
	Email string `json:"email"`
	Name  string `json:"name"`
}

type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type ResetPasswordRequest struct {
	Email       string `json:"email"`
	OldPassword string `json:"oldPassword"`
	NewPassword string `json:"newPassword"`
}
