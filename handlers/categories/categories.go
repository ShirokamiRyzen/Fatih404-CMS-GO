package categories

import (
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type CategoryInput struct {
	Name        string  `json:"name"`
	Description *string `json:"description"`
}

func (f *CategoryInput) Authorize(r *web.Request) error {
	return auth.Authorize(r, models.ManageCategories())
}

func (f *CategoryInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(100)),
		rule.Field(&f.Description, rule.Max(255)),
	)
}

type CategoryFilters struct {
	Q string `json:"q"`
}

func Index(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageCategories()); err != nil {
		return web.Fail(err)
	}

	filters, err := r.Query[CategoryFilters]()
	if err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.Category]().
		OrderBy("name").
		WithCount("posts")

	if filters.Q != "" {
		query = query.WhereGroup(func(q *model.Builder[models.Category]) *model.Builder[models.Category] {
			return q.WhereContains("name", filters.Q).OrWhereLike("slug", "%"+filters.Q+"%", false)
		})
	}

	categories, err := query.Paginate(r, r.Page(15))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Studio/Categories/Index", inertia.Props{
		"categories": categories.WithQueryString(),
		"filters":    filters,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[CategoryInput]()
	if err != nil {
		return web.Fail(err)
	}

	name := strings.TrimSpace(form.Name)
	slug := actions.Slugify(name)

	exists, err := model.Query[models.Category]().WhereEq("slug", slug).Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if exists {
		return web.Invalid("name", "A category with this name already exists.")
	}

	var desc *string
	if form.Description != nil && strings.TrimSpace(*form.Description) != "" {
		v := strings.TrimSpace(*form.Description)
		desc = &v
	}

	category := models.Category{
		Name:        name,
		Slug:        slug,
		Description: desc,
	}
	if err := model.Create(r, &category); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Category created.")

	return web.Back()
}

func Update(r *web.Request) *web.Response {
	category, err := model.FromRoute[models.Category](r)
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[CategoryInput]()
	if err != nil {
		return web.Fail(err)
	}

	name := strings.TrimSpace(form.Name)
	slug := actions.Slugify(name)

	exists, err := model.Query[models.Category]().WhereEq("slug", slug).Where("id", "!=", category.ID).Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if exists {
		return web.Invalid("name", "A category with this name already exists.")
	}

	category.Name = name
	category.Slug = slug
	if form.Description != nil && strings.TrimSpace(*form.Description) != "" {
		v := strings.TrimSpace(*form.Description)
		category.Description = &v
	} else {
		category.Description = nil
	}

	if err := model.Save(r, &category); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Category updated.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageCategories()); err != nil {
		return web.Fail(err)
	}

	category, err := model.FromRoute[models.Category](r)
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &category); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Category deleted.")

	return web.Back()
}
