package profile

import (
	"context"
	"regexp"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

var usernamePattern = regexp.MustCompile(`^[a-z0-9_.-]{3,60}$`)

type UpdateProfile struct {
	Name     string  `json:"name"`
	Username string  `json:"username"`
	Email    string  `json:"email"`
	Phone    *string `json:"phone"`
	Bio      *string `json:"bio"`
}

func (f *UpdateProfile) Rules(r *web.Request) (validation.Rules, error) {
	user := models.CurrentUser(r)
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Username,
			rule.Required,
			rule.Func(func(_ context.Context, field validation.Field) error {
				v := strings.ToLower(strings.TrimSpace(field.String()))
				if !usernamePattern.MatchString(v) {
					return field.Fail("Username must be 3-60 chars of lowercase letters, numbers, '_', '.', or '-'.")
				}
				return nil
			}),
			model.Unique[models.User]().Ignore(user),
		),
		rule.Field(&f.Email, rule.Required, rule.Email, model.Unique[models.User]().Ignore(user)),
		rule.Field(&f.Phone, rule.Max(30)),
		rule.Field(&f.Bio, rule.Max(500)),
	), nil
}

type UpdateAvatarForm struct {
	Avatar *web.Upload `json:"avatar"`
}

func (f *UpdateAvatarForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Avatar, rule.Required, rule.Image, rule.Max(5120)),
	)
}

type UpdatePasswordForm struct {
	CurrentPassword string `json:"current_password"`
	Password        string `json:"password"`
}

func (f *UpdatePasswordForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.CurrentPassword, rule.Required, auth.CurrentPassword),
		rule.Field(&f.Password, rule.Required, rule.Min(8), hash.Password, rule.Confirmed),
	)
}

func Edit(r *web.Request) *web.Response {
	return inertia.Render("Studio/Profile/Edit", inertia.Props{
		"user": models.CurrentUser(r),
	})
}

func Update(r *web.Request) *web.Response {
	form, err := r.Validate[UpdateProfile]()
	if err != nil {
		return web.Fail(err)
	}

	user, err := model.Find[models.User](r, models.CurrentUser(r).ID)
	if err != nil {
		return web.Fail(err)
	}
	user.Name = strings.TrimSpace(form.Name)
	user.Username = strings.ToLower(strings.TrimSpace(form.Username))
	user.Email = strings.ToLower(strings.TrimSpace(form.Email))
	user.Phone = trimPtr(form.Phone)
	user.Bio = trimPtr(form.Bio)

	if err := model.Save(r, &user); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Profile updated.")

	return web.Back()
}

func UpdateAvatar(r *web.Request) *web.Response {
	form, err := r.Validate[UpdateAvatarForm]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	disk := storage.Use("public")

	storedPath, err := form.Avatar.Store(r, disk, "uploads/avatars")
	if err != nil {
		return web.Fail(err)
	}

	fileURL, err := disk.URL(r, storedPath)
	if err != nil {
		fileURL = "/storage/" + storedPath
	}

	deleteOldAvatar(r, disk, user.Avatar)
	user.Avatar = &fileURL

	if _, err := db.Table("users").WhereEq("id", user.ID).Update(r, db.Values{"avatar": fileURL}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Profile photo updated.")

	return web.Back()
}

func DestroyAvatar(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	disk := storage.Use("public")

	deleteOldAvatar(r, disk, user.Avatar)
	user.Avatar = nil

	if _, err := db.Table("users").WhereEq("id", user.ID).Update(r, db.Values{"avatar": nil}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Profile photo removed.")

	return web.Back()
}

func UpdatePassword(r *web.Request) *web.Response {
	form, err := r.Validate[UpdatePasswordForm]()
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.UpdatePassword(r, form.Password); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Password updated.")

	return web.Back()
}

func deleteOldAvatar(r *web.Request, disk *storage.Disk, oldURL *string) {
	if oldURL == nil {
		return
	}
	if _, rel, ok := strings.Cut(*oldURL, "/storage/"); ok && strings.HasPrefix(rel, "uploads/avatars/") {
		_ = disk.Delete(r, rel)
	}
}

func trimPtr(s *string) *string {
	if s == nil {
		return nil
	}
	v := strings.TrimSpace(*s)
	if v == "" {
		return nil
	}
	return &v
}
