package apiv1

import (
	"errors"
	"strings"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type PostFilters struct {
	Q      string `json:"q"`
	Status string `json:"status"`
	Limit  int    `json:"limit"`
}

type CreatePostInput struct {
	Title           string   `json:"title"`
	Content         string   `json:"content"`
	Excerpt         *string  `json:"excerpt"`
	CoverImage      *string  `json:"cover_image"`
	MetaTitle       *string  `json:"meta_title"`
	MetaDescription *string  `json:"meta_description"`
	OGImage         *string  `json:"og_image"`
	CategoryID      *int64   `json:"category_id"`
	CategorySlug    *string  `json:"category_slug"`
	Tags            []string `json:"tags"`
	Status          string   `json:"status"`
	PublishedAt     *string  `json:"published_at"`
}

func (f *CreatePostInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title, rule.Required, rule.Max(255)),
		rule.Field(&f.Content, rule.Required),
		rule.Field(&f.Excerpt, rule.Max(500)),
		rule.Field(&f.CoverImage, rule.Max(500)),
		rule.Field(&f.MetaTitle, rule.Max(160)),
		rule.Field(&f.MetaDescription, rule.Max(320)),
		rule.Field(&f.OGImage, rule.Max(500)),
		rule.Field(&f.CategoryID, model.Exists[models.Category]()),
		rule.Field(&f.Tags, rule.Max(20)),
		rule.Field(&f.Status, rule.In("draft", "published")),
	)
}

type UpdatePostInput struct {
	Title           validation.Sometimes[string]   `json:"title"`
	Content         validation.Sometimes[string]   `json:"content"`
	Excerpt         validation.Sometimes[*string]  `json:"excerpt"`
	CoverImage      validation.Sometimes[*string]  `json:"cover_image"`
	MetaTitle       validation.Sometimes[*string]  `json:"meta_title"`
	MetaDescription validation.Sometimes[*string]  `json:"meta_description"`
	OGImage         validation.Sometimes[*string]  `json:"og_image"`
	CategoryID      validation.Sometimes[*int64]   `json:"category_id"`
	CategorySlug    validation.Sometimes[*string]  `json:"category_slug"`
	Tags            validation.Sometimes[[]string] `json:"tags"`
	Status          validation.Sometimes[string]   `json:"status"`
	PublishedAt     validation.Sometimes[*string]  `json:"published_at"`
}

func (f *UpdatePostInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title, rule.Required, rule.Max(255)),
		rule.Field(&f.Content, rule.Required),
		rule.Field(&f.Excerpt, rule.Max(500)),
		rule.Field(&f.CoverImage, rule.Max(500)),
		rule.Field(&f.MetaTitle, rule.Max(160)),
		rule.Field(&f.MetaDescription, rule.Max(320)),
		rule.Field(&f.OGImage, rule.Max(500)),
		rule.Field(&f.CategoryID, model.Exists[models.Category]()),
		rule.Field(&f.Tags, rule.Max(20)),
		rule.Field(&f.Status, rule.In("draft", "published")),
	)
}

type CreateCategoryInput struct {
	Name        string  `json:"name"`
	Description *string `json:"description"`
}

func (f *CreateCategoryInput) Authorize(r *web.Request) error {
	return auth.Authorize(r, models.ManageCategories())
}

func (f *CreateCategoryInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(100)),
		rule.Field(&f.Description, rule.Max(255)),
	)
}

func Me(r *web.Request) *web.Response {
	return web.JSON(models.CurrentUser(r))
}

func ListPosts(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	filters, err := r.Query[PostFilters]()
	if err != nil {
		return web.Fail(err)
	}

	limit := filters.Limit
	if limit <= 0 || limit > 100 {
		limit = 25
	}

	query := model.Query[models.Post]().
		With("user", "category", "tags").
		WithCount("comments").
		Latest("updated_at").
		Latest("id").
		Limit(limit)

	if !user.IsAdmin() {
		query = query.WhereEq("user_id", user.ID)
	}
	if filters.Q != "" {
		query = query.WhereContains("title", filters.Q)
	}
	if filters.Status == string(models.StatusDraft) || filters.Status == string(models.StatusPublished) {
		query = query.WhereEq("status", filters.Status)
	}

	posts, err := query.Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]any{"data": posts})
}

func ShowPost(r *web.Request) *web.Response {
	post, err := model.Query[models.Post]().
		With("user", "category", "tags").
		WithCount("comments").
		FromRoute(r)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.UpdatePost(&post)); err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]any{"data": post})
}

func CreatePost(r *web.Request) *web.Response {
	form, err := r.Validate[CreatePostInput]()
	if err != nil {
		return web.Fail(err)
	}

	categoryID := form.CategoryID
	if categoryID == nil && form.CategorySlug != nil && strings.TrimSpace(*form.CategorySlug) != "" {
		cat, err := model.Query[models.Category]().WhereEq("slug", strings.TrimSpace(*form.CategorySlug)).First(r)
		if err != nil {
			return web.Invalid("category_slug", "Category not found.")
		}
		categoryID = &cat.ID
	}

	status := models.PostStatus(form.Status)
	if status == "" {
		status = models.StatusDraft
	}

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
		CategoryID:      categoryID,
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

	if len(form.Tags) > 0 {
		if err := actions.SyncPostTags(r, &post, form.Tags); err != nil {
			return web.Fail(err)
		}
	}

	if err := model.Load(r, &post, "user", "category", "tags"); err != nil {
		return web.Fail(err)
	}

	return web.Created(map[string]any{"data": post})
}

func UpdatePost(r *web.Request) *web.Response {
	post, err := model.FromRoute[models.Post](r)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.UpdatePost(&post)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdatePostInput]()
	if err != nil {
		return web.Fail(err)
	}

	if form.Title.Present {
		title := strings.TrimSpace(form.Title.Value)
		if title != post.Title {
			slug, err := actions.UniquePostSlug(r, title, post.PublishedAt, post.ID)
			if err != nil {
				return web.Fail(err)
			}
			post.Slug = slug
		}
		post.Title = title
	}
	if form.Content.Present {
		post.Content = form.Content.Value
		post.ReadingTime = actions.EstimateReadingTime(form.Content.Value)
	}
	if form.Excerpt.Present {
		post.Excerpt = trimPtr(form.Excerpt.Value)
	}
	if form.CoverImage.Present {
		post.CoverImage = trimPtr(form.CoverImage.Value)
	}
	if form.MetaTitle.Present {
		post.MetaTitle = trimPtr(form.MetaTitle.Value)
	}
	if form.MetaDescription.Present {
		post.MetaDescription = trimPtr(form.MetaDescription.Value)
	}
	if form.OGImage.Present {
		post.OGImage = trimPtr(form.OGImage.Value)
	}
	if form.CategoryID.Present {
		post.CategoryID = form.CategoryID.Value
	} else if form.CategorySlug.Present && form.CategorySlug.Value != nil && strings.TrimSpace(*form.CategorySlug.Value) != "" {
		cat, err := model.Query[models.Category]().WhereEq("slug", strings.TrimSpace(*form.CategorySlug.Value)).First(r)
		if err != nil {
			return web.Invalid("category_slug", "Category not found.")
		}
		post.CategoryID = &cat.ID
	}
	if form.Status.Present {
		post.Status = models.PostStatus(form.Status.Value)
	}

	var rawPub *string
	if form.PublishedAt.Present {
		rawPub = form.PublishedAt.Value
	}
	publishedAt, err := resolvePublishedAt(r, post.Status, rawPub, post.PublishedAt)
	if err != nil {
		return web.Invalid("published_at", "Invalid publish date format.")
	}
	post.PublishedAt = publishedAt

	if err := model.Save(r, &post); err != nil {
		return web.Fail(err)
	}

	if form.Tags.Present {
		if err := actions.SyncPostTags(r, &post, form.Tags.Value); err != nil {
			return web.Fail(err)
		}
	}

	if err := model.Load(r, &post, "user", "category", "tags"); err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]any{"data": post})
}

func DeletePost(r *web.Request) *web.Response {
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

	return web.NoContent()
}

func ListCategories(r *web.Request) *web.Response {
	categories, err := model.Query[models.Category]().
		OrderBy("name").
		WithCount("posts").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]any{"data": categories})
}

func CreateCategory(r *web.Request) *web.Response {
	form, err := r.Validate[CreateCategoryInput]()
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

	category := models.Category{
		Name:        name,
		Slug:        slug,
		Description: trimPtr(form.Description),
	}
	if err := model.Create(r, &category); err != nil {
		return web.Fail(err)
	}

	return web.Created(map[string]any{"data": category})
}

func ListTags(r *web.Request) *web.Response {
	tags, err := model.Query[models.Tag]().
		OrderBy("name").
		WithCount("posts").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]any{"data": tags})
}

func ListComments(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	query := model.Query[models.Comment]().
		With("post", "user").
		Latest("created_at").
		Latest("id").
		Limit(50)

	if !user.IsAdmin() {
		query = query.HasWhere("post", func(q *model.Builder[models.Post]) *model.Builder[models.Post] {
			return q.WhereEq("user_id", user.ID)
		})
	}

	comments, err := query.Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]any{"data": comments})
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
