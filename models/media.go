package models

import (
	"time"

	"go.laravel.com/model"
)

type Media struct {
	model.Model

	ID        int64     `json:"id"`
	UserID    int64     `json:"user_id"`
	Disk      string    `json:"disk" db:",default"`
	Path      string    `json:"path"`
	URL       string    `json:"url"`
	MimeType  string    `json:"mime_type"`
	Kind      string    `json:"kind"`
	Size      int64     `json:"size" db:",default"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`

	User *User `json:"user,omitzero" model:"belongs_to"`
}
