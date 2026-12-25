package users

import (
	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Index(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageUsers()); err != nil {
		return web.Fail(err)
	}

	users, err := model.Query[models.User]().
		WithCount("posts").
		OrderBy("role").
		OrderBy("name").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Studio/Users/Index", inertia.Props{
		"users": users,
	})
}
