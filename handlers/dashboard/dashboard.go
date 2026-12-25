package dashboard

import (
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	postsQuery := model.Query[models.Post]()
	if !user.IsAdmin() {
		postsQuery = postsQuery.WhereEq("user_id", user.ID)
	}

	totalPosts, err := postsQuery.Count(r)
	if err != nil {
		return web.Fail(err)
	}

	publishedPosts, err := postsQuery.WhereEq("status", models.StatusPublished).Count(r)
	if err != nil {
		return web.Fail(err)
	}

	draftPosts, err := postsQuery.WhereEq("status", models.StatusDraft).Count(r)
	if err != nil {
		return web.Fail(err)
	}

	commentsQuery := model.Query[models.Comment]()
	if !user.IsAdmin() {
		commentsQuery = commentsQuery.HasWhere("post", func(q *model.Builder[models.Post]) *model.Builder[models.Post] {
			return q.WhereEq("user_id", user.ID)
		})
	}
	totalComments, err := commentsQuery.Count(r)
	if err != nil {
		return web.Fail(err)
	}

	var totalViews int64
	if user.IsAdmin() {
		totalViews, err = db.SelectOne[int64](r, "select coalesce(sum(views), 0) from posts")
	} else {
		totalViews, err = db.SelectOne[int64](r, "select coalesce(sum(views), 0) from posts where user_id = ?", user.ID)
	}
	if err != nil {
		return web.Fail(err)
	}

	recentPosts, err := postsQuery.
		With("user", "category", "tags").
		WithCount("comments").
		Latest("updated_at").
		Limit(5).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Studio/Dashboard", inertia.Props{
		"stats": map[string]any{
			"total_posts":     totalPosts,
			"published_posts": publishedPosts,
			"draft_posts":     draftPosts,
			"total_comments":  totalComments,
			"total_views":     totalViews,
		},
		"recentPosts": recentPosts,
	})
}
