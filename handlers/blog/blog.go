package blog

import (
	"fmt"
	"regexp"
	"strings"
	"time"

	"go.laravel.com/config"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/head"
	"go.laravel.com/head/jsonld"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/pagination"
	"go.laravel.com/web"

	"app/models"
)

var (
	stripHTMLRegex = regexp.MustCompile(`<[^>]*>`)
	firstImgRegex  = regexp.MustCompile(`(?i)<img[^>]+src=["']([^"']+)["']`)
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

	cfg := config.From(r)
	baseURL := strings.TrimRight(cfg.App.URL, "/")
	pageTitle := "Journal"
	if filters.Category != "" {
		pageTitle = fmt.Sprintf("Category: %s", filters.Category)
	} else if filters.Tag != "" {
		pageTitle = fmt.Sprintf("#%s", filters.Tag)
	}

	head.Merge(r, head.Paginated(posts))
	head.Merge(r, head.Head{
		Title:    pageTitle,
		SiteName: cfg.App.Name,
		Meta: map[string]string{
			"og:url": baseURL + "/",
		},
		Schemas: []head.Schema{
			jsonld.WebSite{
				Name: cfg.App.Name,
				URL:  baseURL,
			},
		},
	})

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

	mergePostHead(r, &post)

	return inertia.Render("Blog/Show", inertia.Props{
		"post": post,
	})
}

func mergePostHead(r *web.Request, post *models.Post) {
	cfg := config.From(r)
	baseURL := strings.TrimRight(cfg.App.URL, "/")
	postURL := fmt.Sprintf("%s/posts/%s", baseURL, post.Slug)

	title := post.Title
	if post.MetaTitle != nil && strings.TrimSpace(*post.MetaTitle) != "" {
		title = strings.TrimSpace(*post.MetaTitle)
	}

	description := summarizePost(post)

	imageURL := "/og-default.png"
	if post.OGImage != nil && strings.TrimSpace(*post.OGImage) != "" {
		imageURL = strings.TrimSpace(*post.OGImage)
	} else if post.CoverImage != nil && strings.TrimSpace(*post.CoverImage) != "" {
		imageURL = strings.TrimSpace(*post.CoverImage)
	} else if match := firstImgRegex.FindStringSubmatch(post.Content); len(match) > 1 && strings.TrimSpace(match[1]) != "" {
		imageURL = strings.TrimSpace(match[1])
	}
	absImageURL := resolveAbsURL(baseURL, imageURL)
	ogImageURL := fmt.Sprintf("%s/og/posts/%s/image.jpg?v=%d", baseURL, post.Slug, post.UpdatedAt.Unix())

	meta := map[string]string{
		"article:modified_time": post.UpdatedAt.UTC().Format(time.RFC3339),
		"og:url":                postURL,
		"og:image":              ogImageURL,
		"og:image:secure_url":   ogImageURL,
		"og:image:type":         "image/jpeg",
		"og:image:width":        "1200",
		"og:image:height":       "630",
		"twitter:image":         ogImageURL,
	}
	if post.PublishedAt != nil {
		meta["article:published_time"] = post.PublishedAt.UTC().Format(time.RFC3339)
	}
	if post.Category != nil {
		meta["article:section"] = post.Category.Name
	}

	var author *jsonld.Person
	if post.User != nil {
		meta["article:author"] = post.User.Name
		author = &jsonld.Person{Name: post.User.Name}
		if post.User.Avatar != nil && *post.User.Avatar != "" {
			author.Image = resolveAbsURL(baseURL, *post.User.Avatar)
		}
	}

	publishedAt := post.CreatedAt
	if post.PublishedAt != nil {
		publishedAt = *post.PublishedAt
	}

	h := head.Head{
		Title:       title,
		Description: description,
		Type:        "article",
		SiteName:    cfg.App.Name,
		Canonical:   head.CanonicalURL("/posts/" + post.Slug),
		TwitterCard: "summary_large_image",
		Images: []head.Image{
			{URL: ogImageURL, Width: 1200, Height: 630, Alt: title},
		},
		Meta: meta,
		Schemas: []head.Schema{
			jsonld.Article{
				Headline:      title,
				Description:   description,
				Image:         absImageURL,
				URL:           postURL,
				Author:        author,
				DatePublished: publishedAt,
				DateModified:  post.UpdatedAt,
			},
			jsonld.Breadcrumbs{
				{Name: "Home", URL: baseURL},
				{Name: post.Title, URL: postURL},
			},
		},
	}

	if post.Status != models.StatusPublished {
		h.Robots = "noindex, nofollow"
	}

	head.Merge(r, h)
}

func summarizePost(post *models.Post) string {
	if post.MetaDescription != nil && strings.TrimSpace(*post.MetaDescription) != "" {
		return strings.TrimSpace(*post.MetaDescription)
	}
	if post.Excerpt != nil && strings.TrimSpace(*post.Excerpt) != "" {
		return strings.TrimSpace(*post.Excerpt)
	}
	plain := strings.Join(strings.Fields(stripHTMLRegex.ReplaceAllString(post.Content, " ")), " ")
	if len(plain) > 160 {
		return strings.TrimSpace(plain[:157]) + "..."
	}
	return plain
}

func resolveAbsURL(baseURL, raw string) string {
	if strings.HasPrefix(raw, "http://") || strings.HasPrefix(raw, "https://") {
		return raw
	}
	if strings.HasPrefix(raw, "/") {
		return baseURL + raw
	}
	return baseURL + "/" + raw
}

var _ *pagination.Paginator[models.Post]
