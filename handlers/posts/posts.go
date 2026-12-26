package posts

import (
	"errors"
	"strings"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type PostFilters struct {
	Q          string `json:"q"`
	Status     string `json:"status"`
	CategoryID int64  `json:"category_id"`
}

type PostInput struct {
	Title           string   `json:"title"`
	Excerpt         *string  `json:"excerpt"`
	Content         string   `json:"content"`
	CoverImage      *string  `json:"cover_image"`
	MetaTitle       *string  `json:"meta_title"`
	MetaDescription *string  `json:"meta_description"`
	OGImage         *string  `json:"og_image"`
	CategoryID      *int64   `json:"category_id"`
	Tags            []string `json:"tags"`
	Status          string   `json:"status"`
	PublishedAt     *string  `json:"published_at"`
}

func (f *PostInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title, rule.Required, rule.Max(255)),
		rule.Field(&f.Excerpt, rule.Max(500)),
		rule.Field(&f.Content, rule.Required),
		rule.Field(&f.CoverImage, rule.Max(500)),
		rule.Field(&f.MetaTitle, rule.Max(160)),
		rule.Field(&f.MetaDescription, rule.Max(320)),
		rule.Field(&f.OGImage, rule.Max(500)),
		rule.Field(&f.CategoryID, model.Exists[models.Category]()),
		rule.Field(&f.Tags, rule.Max(20)),
		rule.Field(&f.Status, rule.Required, rule.In("draft", "published")),
	)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	filters, err := r.Query[PostFilters]()
	if err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.Post]().
		With("user", "category", "tags").
		WithCount("comments").
		Latest("updated_at").
		Latest("id")

	if !user.IsAdmin() {
		query = query.WhereEq("user_id", user.ID)
	}
	if filters.Q != "" {
		query = query.WhereContains("title", filters.Q)
	}
	if filters.Status == string(models.StatusDraft) || filters.Status == string(models.StatusPublished) {
		query = query.WhereEq("status", filters.Status)
	}
	if filters.CategoryID > 0 {
		query = query.WhereEq("category_id", filters.CategoryID)
	}

	posts, err := query.Paginate(r, r.Page(12))
	if err != nil {
		return web.Fail(err)
	}

	categories, err := model.Query[models.Category]().OrderBy("name").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Studio/Posts/Index", inertia.Props{
		"posts":      posts.WithQueryString(),
		"filters":    filters,
		"categories": categories,
	})
}

func Create(r *web.Request) *web.Response {
	categories, err := model.Query[models.Category]().OrderBy("name").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	tags, err := model.Query[models.Tag]().OrderBy("name").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Studio/Posts/Editor", inertia.Props{
		"post":       nil,
		"categories": categories,
		"allTags":    tags,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[PostInput]()
	if err != nil {
		return web.Fail(err)
	}

	status := models.PostStatus(form.Status)
	publishedAt, err := resolvePublishedAt(r, status, form.PublishedAt, nil)
	if err != nil {
		return web.Invalid("published_at", "Invalid publish date format.")
	}

	slug, err := actions.UniquePostSlug(r, form.Title, publishedAt, 0)
	if err != nil {
		return web.Fail(err)
	}

	post := models.Post{
		UserID:          models.CurrentUser(r).ID,
		CategoryID:      form.CategoryID,
		Title:           strings.TrimSpace(form.Title),
		Slug:            slug,
		Excerpt:         trimPtr(form.Excerpt),
		Content:         form.Content,
		CoverImage:      trimPtr(form.CoverImage),
		MetaTitle:       trimPtr(form.MetaTitle),
		MetaDescription: trimPtr(form.MetaDescription),
		OGImage:         trimPtr(form.OGImage),
		Status:          status,
		ReadingTime:     actions.EstimateReadingTime(form.Content),
		PublishedAt:     publishedAt,
	}

	if err := model.Create(r, &post); err != nil {
		return web.Fail(err)
	}

	if err := actions.SyncPostTags(r, &post, form.Tags); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Post created.")

	return web.RedirectRoute("studio.posts.edit", &post)
}

func Edit(r *web.Request) *web.Response {
	post, err := model.Query[models.Post]().With("user", "category", "tags").FromRoute(r)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.UpdatePost(&post)); err != nil {
		return web.Fail(err)
	}

	categories, err := model.Query[models.Category]().OrderBy("name").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	tags, err := model.Query[models.Tag]().OrderBy("name").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Studio/Posts/Editor", inertia.Props{
		"post":       post,
		"categories": categories,
		"allTags":    tags,
	})
}

func Update(r *web.Request) *web.Response {
	post, err := model.FromRoute[models.Post](r)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.UpdatePost(&post)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[PostInput]()
	if err != nil {
		return web.Fail(err)
	}

	status := models.PostStatus(form.Status)
	publishedAt, err := resolvePublishedAt(r, status, form.PublishedAt, post.PublishedAt)
	if err != nil {
		return web.Invalid("published_at", "Invalid publish date format.")
	}

	title := strings.TrimSpace(form.Title)
	if title != post.Title {
		slug, err := actions.UniquePostSlug(r, title, publishedAt, post.ID)
		if err != nil {
			return web.Fail(err)
		}
		post.Slug = slug
	}

	post.CategoryID = form.CategoryID
	post.Title = title
	post.Excerpt = trimPtr(form.Excerpt)
	post.Content = form.Content
	post.CoverImage = trimPtr(form.CoverImage)
	post.MetaTitle = trimPtr(form.MetaTitle)
	post.MetaDescription = trimPtr(form.MetaDescription)
	post.OGImage = trimPtr(form.OGImage)
	post.Status = status
	post.ReadingTime = actions.EstimateReadingTime(form.Content)
	post.PublishedAt = publishedAt

	if err := model.Save(r, &post); err != nil {
		return web.Fail(err)
	}

	if err := actions.SyncPostTags(r, &post, form.Tags); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Post saved.")

	return web.RedirectRoute("studio.posts.edit", &post)
}

func Destroy(r *web.Request) *web.Response {
	post, err := model.FromRoute[models.Post](r)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.DeletePost(&post)); err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &post); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Post deleted.")

	return web.RedirectRoute("studio.posts.index")
}

func resolvePublishedAt(r *web.Request, status models.PostStatus, raw *string, existing *time.Time) (*time.Time, error) {
	if raw != nil && strings.TrimSpace(*raw) != "" {
		s := strings.TrimSpace(*raw)
		for _, layout := range []string{time.RFC3339, "2006-01-02T15:04", "2006-01-02 15:04:05", "2006-01-02"} {
			if parsed, err := time.ParseInLocation(layout, s, time.UTC); err == nil {
				return &parsed, nil
			}
		}
		return nil, errors.New("invalid publish date")
	}

	if status == models.StatusPublished {
		if existing != nil {
			return existing, nil
		}
		now := date.Now(r)
		return &now, nil
	}

	return existing, nil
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
