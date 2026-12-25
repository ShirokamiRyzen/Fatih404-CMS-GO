package feature_test

import (
	"net/url"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/laraveltest"
	"go.laravel.com/webtest"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestUserCanUpdateProfileBioAndAvatar(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("public"))
	user := client.Create(factories.User)

	client.Get("/studio/profile").AssertRedirect("/login")

	client.ActingAs(&user).
		Get("/studio/profile").
		AssertOK().
		AssertInertia("Studio/Profile/Edit")

	client.ActingAs(&user).
		From("/studio/profile").
		Put("/studio/profile", url.Values{
			"name":     {"Fatih Updated"},
			"username": {user.Username},
			"email":    {user.Email},
			"phone":    {"+6281234567890"},
			"bio":      {"Keep shipping simple things."},
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("users", db.Values{
		"id":   user.ID,
		"name": "Fatih Updated",
		"bio":  "Keep shipping simple things.",
	})

	client.ActingAs(&user).
		From("/studio/profile").
		Upload("/studio/profile/avatar", nil, webtest.FakeImage("avatar", "avatar.png", 400, 400)).
		AssertRedirectBack()

	client.Refresh(&user)
	if user.Avatar == nil || *user.Avatar == "" {
		t.Fatal("expected user avatar URL to be saved")
	}

	post := client.Create(factories.Post.For(user), func(p *models.Post) {
		p.Slug = "profile-post-25-12-2026"
	})

	client.Get("/posts/"+post.Slug).
		AssertOK().
		AssertProp("post.user.bio", "Keep shipping simple things.").
		AssertProp("post.user.avatar", *user.Avatar)

	client.ActingAs(&user).
		From("/studio/profile").
		Delete("/studio/profile/avatar").
		AssertRedirectBack()

	client.Refresh(&user)
	if user.Avatar != nil {
		t.Errorf("expected user avatar to be nil after removal, got %q", *user.Avatar)
	}
}
