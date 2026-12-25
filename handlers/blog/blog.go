package blog

import (
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/pagination"
	"go.laravel.com/web"
	"go.laravel.com/inertia"

	"app/models"
)

type PostFilters struct {
	Q        string `json:"q"`
	Category string `json:"category"`
	Tag      string `json:"tag"`
	Year     int    `json:"year"`
	Month    int    `json:"month"`
	Day      int    `json:"day"`
}

func Index(r *web.Request) *web.Response {
	filters, err := r.Query[PostFilters]()
	if err != nil {
		return web.Fail(err)
	}

	now := date.Now(r)
	query := model.Query[models.Post]().
		WhereEq("status", models.StatusPublished).
		WhereNotNull("published_at").
		Where("published_at", "<=", now).
		With("user", "category", "tags").
		WithCount("comments").
		Latest("published_at").
		Latest("id")

	if filters.Q != "" {
		query = query.WhereGroup(func(q *model.Builder[models.Post]) *model.Builder[models.Post] {
			return q.WhereContains("title", filters.Q).OrWhereLike("excerpt", "%"+filters.Q+"%", false)
		})
	}
	if filters.Category != "" {
		query = query.HasWhere("category", func(q *model.Builder[models.Category]) *model.Builder[models.Category] {
			return q.WhereEq("slug", filters.Category)
		})
	}
	if filters.Tag != "" {
		query = query.HasWhere("tags", func(q *model.Builder[models.Tag]) *model.Builder[models.Tag] {
			return q.WhereEq("slug", filters.Tag)
		})
	}
	if filters.Year > 0 {
		query = query.WhereYear("published_at", "=", filters.Year)
	}
	if filters.Month >= 1 && filters.Month <= 12 {
		query = query.WhereMonth("published_at", "=", filters.Month)
	}
	if filters.Day >= 1 && filters.Day <= 31 {
		query = query.WhereDay("published_at", "=", filters.Day)
	}

	posts, err := query.Paginate(r, r.Page(9))
	if err != nil {
		return web.Fail(err)
	}

	categories, err := model.Query[models.Category]().OrderBy("name").WithCount("posts").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	tags, err := model.Query[models.Tag]().OrderBy("name").WithCount("posts").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	years, err := db.Select[int](r,
		"select distinct year(published_at) as y from posts where status = ? and published_at is not null order by y desc",
		models.StatusPublished,
	)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Blog/Index", inertia.Props{
		"posts":      posts.WithQueryString(),
		"categories": categories,
		"tags":       tags,
		"years":      years,
		"filters":    filters,
	})
}

func Show(r *web.Request) *web.Response {
	slug := r.PathValue("slug")
	post, err := model.Query[models.Post]().
		WhereEq("slug", slug).
		With("user", "category", "tags").
		WithWhere("comments", func(q *model.Builder[models.Comment]) *model.Builder[models.Comment] {
			return q.With("user").OrderBy("created_at").OrderBy("id")
		}).
		First(r)
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	canPreview := user != nil && (user.IsAdmin() || user.ID == post.UserID)
	if post.Status != models.StatusPublished && !canPreview {
		return web.Abort(404)
	}

	if post.Status == models.StatusPublished {
		_, _ = db.Exec(r, "update posts set views = views + 1 where id = ?", post.ID)
		post.Views++
	}

	return inertia.Render("Blog/Show", inertia.Props{
		"post": post,
	})
}

var _ *pagination.Paginator[models.Post]
