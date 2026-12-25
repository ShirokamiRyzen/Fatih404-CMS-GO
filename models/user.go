package models

import (
	"context"
	"strconv"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/model"
)

type Role string

const (
	RoleAdmin  Role = "admin"
	RoleWriter Role = "writer"
)

type User struct {
	model.Model

	ID              int64      `json:"id"`
	Username        string     `json:"username"`
	Name            string     `json:"name"`
	Email           string     `json:"email"`
	Phone           *string    `json:"phone"`
	Avatar          *string    `json:"avatar"`
	Bio             *string    `json:"bio"`
	Role            Role       `json:"role" db:",default"`
	EmailVerifiedAt *time.Time `json:"email_verified_at"`
	Password        string     `json:"-"`
	RememberToken   *string    `json:"-"`
	CreatedAt       time.Time  `json:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at"`

	Posts      []Post `json:"posts,omitzero" model:"has_many"`
	PostsCount *int   `json:"posts_count,omitzero" model:"count"`
}

var _ auth.Authenticatable = User{}

func (u User) AuthIdentifier() string {
	return strconv.FormatInt(u.ID, 10)
}

func (u User) AuthPassword() string {
	return u.Password
}

func (u User) AuthRememberToken() string {
	if u.RememberToken == nil {
		return ""
	}

	return *u.RememberToken
}

func (u User) IsAdmin() bool {
	return u.Role == RoleAdmin
}

func (u User) IsWriter() bool {
	return u.Role == RoleWriter
}

func CurrentUser(ctx context.Context) *User {
	return auth.User[User](ctx)
}

// Users customizes login lookup so users can authenticate with either email or username.
type Users struct {
	auth.ModelUsers[User]
}

func (Users) FindForLogin(ctx context.Context, login string) (*User, error) {
	user, err := model.Query[User]().
		WhereEq("email", login).
		OrWhereEq("username", login).
		First(ctx)

	return auth.Found(&user, err)
}

func ManageUsers() auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		return auth.Allow(user.IsAdmin())
	}
}
