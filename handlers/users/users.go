package users

import (
	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

type UserFilters struct {
	Q    string `json:"q"`
	Role string `json:"role"`
}

func Index(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageUsers()); err != nil {
		return web.Fail(err)
	}

	filters, err := r.Query[UserFilters]()
	if err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.User]().
		WithCount("posts").
		OrderBy("role").
		OrderBy("name")

	if filters.Q != "" {
		query = query.WhereGroup(func(q *model.Builder[models.User]) *model.Builder[models.User] {
			return q.WhereContains("name", filters.Q).
				OrWhereLike("username", "%"+filters.Q+"%", false).
				OrWhereLike("email", "%"+filters.Q+"%", false)
		})
	}
	if filters.Role == string(models.RoleAdmin) || filters.Role == string(models.RoleWriter) {
		query = query.WhereEq("role", filters.Role)
	}

	users, err := query.Paginate(r, r.Page(15))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Studio/Users/Index", inertia.Props{
		"users":   users.WithQueryString(),
		"filters": filters,
	})
}
