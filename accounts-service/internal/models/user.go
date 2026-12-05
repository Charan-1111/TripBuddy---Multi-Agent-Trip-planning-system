package models

type User struct {
	UserId            string         `json:"user_id"`
	Name              string         `json:"name"`
	Email             string         `json:"email"`
	MobileNumber      string         `json:"mobile_number"`
	TravelPreferences map[string]any `json:"travel_preferences"`
}
