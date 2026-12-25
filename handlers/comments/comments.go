package comments

import (
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type StoreComment struct {
	ParentID   *int64 `json:"parent_id"`
	AuthorName string `json:"author_name"`
	Body       string `json:"body"`
}

func (f *StoreComment) Rules(r *web.Request) (validation.Rules, error) {
	return validation.For(f,
		rule.Field(&f.AuthorName,
			rule.When(models.CurrentUser(r) == nil, rule.Required),
			rule.Min(2),
			rule.Max(100),
		),
		rule.Field(&f.Body, rule.Required, rule.Max(5000)),
	), nil
}

func Store(r *web.Request) *web.Response {
	slug := r.PathValue("slug")
	post, err := model.Query[models.Post]().
		WhereEq("slug", slug).
		WhereEq("status", models.StatusPublished).
		First(r)
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreComment]()
	if err != nil {
		return web.Fail(err)
	}

	comment := models.Comment{
		PostID: post.ID,
		Body:   strings.TrimSpace(form.Body),
	}

	if form.ParentID != nil && *form.ParentID > 0 {
		parent, err := model.Query[models.Comment]().
			WhereEq("id", *form.ParentID).
			WhereEq("post_id", post.ID).
			First(r)
		if err != nil {
			return web.Abort(422)
		}
		comment.ParentID = &parent.ID
	}

	if user := models.CurrentUser(r); user != nil {
		comment.UserID = &user.ID
		comment.AuthorName = user.Name
	} else {
		comment.AuthorName = strings.TrimSpace(form.AuthorName)
	}

	if err := model.Create(r, &comment); err != nil {
		return web.Fail(err)
	}

	if comment.ParentID != nil {
		inertia.Flash(r, "status", "Reply posted.")
	} else {
		inertia.Flash(r, "status", "Comment posted.")
	}

	return web.RedirectRoute("blog.show", "slug", post.Slug)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	query := model.Query[models.Comment]().
		With("post", "user").
		Latest("created_at").
		Latest("id")

	if !user.IsAdmin() {
		query = query.HasWhere("post", func(q *model.Builder[models.Post]) *model.Builder[models.Post] {
			return q.WhereEq("user_id", user.ID)
		})
	}

	comments, err := query.Paginate(r, r.Page(20))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Studio/Comments/Index", inertia.Props{
		"comments": comments.WithQueryString(),
	})
}

type UpdateComment struct {
	Body string `json:"body"`
}

func (f *UpdateComment) Rules(_ *web.Request) (validation.Rules, error) {
	return validation.For(f,
		rule.Field(&f.Body, rule.Required, rule.Max(5000)),
	), nil
}

func Update(r *web.Request) *web.Response {
	comment, err := model.Query[models.Comment]().FromRoute(r)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.UpdateComment(&comment)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateComment]()
	if err != nil {
		return web.Fail(err)
	}

	comment.Body = strings.TrimSpace(form.Body)
	if err := model.Save(r, &comment); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Comment updated.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	comment, err := model.Query[models.Comment]().With("post").FromRoute(r)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.DeleteComment(&comment, comment.Post)); err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &comment); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Comment deleted.")

	return web.Back()
}
