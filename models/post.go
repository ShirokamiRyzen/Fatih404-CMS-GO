package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/model"
)

type PostStatus string

const (
	StatusDraft     PostStatus = "draft"
	StatusPublished PostStatus = "published"
)

type Post struct {
	model.Model

	ID              int64      `json:"id"`
	UserID          int64      `json:"user_id"`
	CategoryID      *int64     `json:"category_id"`
	Title           string     `json:"title"`
	Slug            string     `json:"slug"`
	Excerpt         *string    `json:"excerpt"`
	Content         string     `json:"content"`
	CoverImage      *string    `json:"cover_image"`
	MetaTitle       *string    `json:"meta_title"`
	MetaDescription *string    `json:"meta_description"`
	OGImage         *string    `json:"og_image"`
	Status          PostStatus `json:"status" db:",default"`
	Views           int64      `json:"views" db:",default"`
	ReadingTime     int        `json:"reading_time" db:",default"`
	PublishedAt     *time.Time `json:"published_at"`
	CreatedAt       time.Time  `json:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at"`

	User          *User     `json:"user,omitzero" model:"belongs_to"`
	Category      *Category `json:"category,omitzero" model:"belongs_to"`
	Tags          []Tag     `json:"tags,omitzero" model:"belongs_to_many"`
	Comments      []Comment `json:"comments,omitzero" model:"has_many"`
	CommentsCount *int      `json:"comments_count,omitzero" model:"count"`
}

func UpdatePost(post *Post) auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		return auth.Allow(user.IsAdmin() || user.ID == post.UserID)
	}
}

func DeletePost(post *Post) auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		return auth.Allow(user.IsAdmin() || user.ID == post.UserID)
	}
}
