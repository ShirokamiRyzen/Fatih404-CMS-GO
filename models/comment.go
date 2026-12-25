package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/model"
)

type Comment struct {
	model.Model

	ID         int64     `json:"id"`
	PostID     int64     `json:"post_id"`
	ParentID   *int64    `json:"parent_id"`
	UserID     *int64    `json:"user_id"`
	AuthorName string    `json:"author_name"`
	Body       string    `json:"body"`
	LinkColor  string    `json:"link_color" db:",default"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`

	Post *Post `json:"post,omitzero" model:"belongs_to"`
	User *User `json:"user,omitzero" model:"belongs_to"`
}

func UpdateComment(comment *Comment) auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		if user.IsAdmin() {
			return auth.Allow(true)
		}
		if comment.UserID != nil && *comment.UserID == user.ID {
			return auth.Allow(true)
		}

		return auth.Allow(false)
	}
}

func DeleteComment(comment *Comment, post *Post) auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		if user.IsAdmin() {
			return auth.Allow(true)
		}
		if comment.UserID != nil && *comment.UserID == user.ID {
			return auth.Allow(true)
		}
		if post != nil && post.UserID == user.ID {
			return auth.Allow(true)
		}

		return auth.Allow(false)
	}
}
