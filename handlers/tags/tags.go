package tags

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

type TagInput struct {
	Name string `json:"name"`
}

func (f *TagInput) Authorize(r *web.Request) error {
	return auth.Authorize(r, models.ManageTags())
}

func (f *TagInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(80)),
	)
}

func Index(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageTags()); err != nil {
		return web.Fail(err)
	}

	tags, err := model.Query[models.Tag]().
		OrderBy("name").
		WithCount("posts").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Studio/Tags/Index", inertia.Props{
		"tags": tags,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[TagInput]()
	if err != nil {
		return web.Fail(err)
	}

	name := strings.TrimSpace(strings.TrimPrefix(strings.TrimSpace(form.Name), "#"))
	slug := actions.Slugify(name)

	exists, err := model.Query[models.Tag]().WhereEq("slug", slug).Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if exists {
		return web.Invalid("name", "This topic already exists.")
	}

	tag := models.Tag{Name: name, Slug: slug}
	if err := model.Create(r, &tag); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Topic created.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageTags()); err != nil {
		return web.Fail(err)
	}

	tag, err := model.FromRoute[models.Tag](r)
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &tag); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Topic deleted.")

	return web.Back()
}
