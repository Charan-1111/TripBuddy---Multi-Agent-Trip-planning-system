package models

type SignUpRequest struct {
	Name               string   `json:"name"`
	Email              string   `json:"email"`
	Password           string   `json:"password"`
	IsTermsAccepted    bool     `json:"isTermsAccepted"`
	MobileNumber       string   `json:"mobileNum"`
	NotificationsOptIn []string `json:"notificationsOptIn"`
}
