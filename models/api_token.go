package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/model"
)

type APIToken struct {
	model.Model

	ID          int64      `json:"id"`
	UserID      int64      `json:"user_id"`
	Name        string     `json:"name"`
	TokenHash   string     `json:"-"`
	TokenPrefix string     `json:"token_prefix"`
	LastUsedAt  *time.Time `json:"last_used_at"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`

	User *User `json:"user,omitzero" model:"belongs_to"`
}

func DeleteAPIToken(token *APIToken) auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		return auth.Allow(user.IsAdmin() || user.ID == token.UserID)
	}
}
