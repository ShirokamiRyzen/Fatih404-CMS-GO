package search

import (
	"fmt"
	"strings"
	"time"

	"go.laravel.com/config"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

type SearchFilters struct {
	Q        string `json:"q"`
	In       string `json:"in"`
	Category string `json:"category"`
	Tag      string `json:"tag"`
	Tags     string `json:"tags"`
	TagMode  string `json:"tag_mode"`
	Author   string `json:"author"`
	DateFrom string `json:"date_from"`
	DateTo   string `json:"date_to"`
	Year     int    `json:"year"`
	Month    int    `json:"month"`
	Day      int    `json:"day"`
	MinRead  int    `json:"min_read"`
	MaxRead  int    `json:"max_read"`
	MinViews int64  `json:"min_views"`
	HasCover string `json:"has_cover"`
	Sort     string `json:"sort"`
}

type AuthorOption struct {
	ID       int64   `json:"id"`
	Name     string  `json:"name"`
	Username string  `json:"username"`
	Avatar   *string `json:"avatar"`
}

func Index(r *web.Request) *web.Response {
	filters, err := r.Query[SearchFilters]()
	if err != nil {
		return web.Fail(err)
	}

	now := date.Now(r)
	query := model.Query[models.Post]().
		WhereEq("status", models.StatusPublished).
		WhereNotNull("published_at").
		Where("published_at", "<=", now).
		With("user", "category", "tags").
		WithCount("comments")

	q := strings.TrimSpace(filters.Q)
	if q != "" {
		switch filters.In {
		case "title":
			query = query.WhereContains("title", q)
		case "excerpt":
			query = query.WhereLike("excerpt", "%"+q+"%", false)
		case "content":
			query = query.WhereLike("content", "%"+q+"%", false)
		default:
			query = query.WhereGroup(func(b *model.Builder[models.Post]) *model.Builder[models.Post] {
				return b.WhereContains("title", q).
					OrWhereLike("excerpt", "%"+q+"%", false).
					OrWhereLike("content", "%"+q+"%", false)
			})
		}
	}

	if cat := strings.TrimSpace(filters.Category); cat != "" {
		query = query.HasWhere("category", func(b *model.Builder[models.Category]) *model.Builder[models.Category] {
			return b.WhereEq("slug", cat)
		})
	}

	tagSlugs := collectTagSlugs(filters.Tags, filters.Tag)
	if len(tagSlugs) > 0 {
		if filters.TagMode == "all" {
			for _, slug := range tagSlugs {
				s := slug
				query = query.HasWhere("tags", func(b *model.Builder[models.Tag]) *model.Builder[models.Tag] {
					return b.WhereEq("slug", s)
				})
			}
		} else {
			query = query.HasWhere("tags", func(b *model.Builder[models.Tag]) *model.Builder[models.Tag] {
				return b.WhereIn("slug", tagSlugs)
			})
		}
	}

	if author := strings.TrimSpace(filters.Author); author != "" {
		query = query.HasWhere("user", func(b *model.Builder[models.User]) *model.Builder[models.User] {
			return b.WhereEq("username", author)
		})
	}

	if fromStr := strings.TrimSpace(filters.DateFrom); fromStr != "" {
		if fromTime, err := time.Parse("2006-01-02", fromStr); err == nil {
			query = query.Where("published_at", ">=", fromTime)
		}
	}
	if toStr := strings.TrimSpace(filters.DateTo); toStr != "" {
		if toTime, err := time.Parse("2006-01-02", toStr); err == nil {
			query = query.Where("published_at", "<", toTime.AddDate(0, 0, 1))
		}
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

	if filters.MinRead > 0 {
		query = query.Where("reading_time", ">=", filters.MinRead)
	}
	if filters.MaxRead > 0 {
		query = query.Where("reading_time", "<=", filters.MaxRead)
	}
	if filters.MinViews > 0 {
		query = query.Where("views", ">=", filters.MinViews)
	}
	if filters.HasCover == "1" || filters.HasCover == "true" {
		query = query.WhereNotNull("cover_image").Where("cover_image", "!=", "")
	}

	query = applySort(query, filters.Sort)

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

	users, err := model.Query[models.User]().OrderBy("name").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	authors := make([]AuthorOption, 0, len(users))
	for _, u := range users {
		authors = append(authors, AuthorOption{
			ID:       u.ID,
			Name:     u.Name,
			Username: u.Username,
			Avatar:   u.Avatar,
		})
	}

	years, err := db.Select[int](r,
		"select distinct year(published_at) as y from posts where status = ? and published_at is not null order by y desc",
		models.StatusPublished,
	)
	if err != nil {
		return web.Fail(err)
	}

	cfg := config.From(r)
	pageTitle := "Advanced Search"
	if q != "" {
		pageTitle = fmt.Sprintf("Search: %s", q)
	}

	head.Merge(r, head.Paginated(posts))
	head.Merge(r, head.Head{
		Title:    pageTitle,
		SiteName: cfg.App.Name,
		Robots:   "noindex, follow",
	})

	return inertia.Render("Blog/Search", inertia.Props{
		"posts":      posts.WithQueryString(),
		"categories": categories,
		"tags":       tags,
		"authors":    authors,
		"years":      years,
		"filters":    filters,
	})
}

func collectTagSlugs(tagsCSV, singleTag string) []string {
	seen := make(map[string]struct{})
	var slugs []string

	add := func(raw string) {
		s := strings.TrimSpace(raw)
		if s == "" {
			return
		}
		if _, ok := seen[s]; ok {
			return
		}
		seen[s] = struct{}{}
		slugs = append(slugs, s)
	}

	for _, part := range strings.Split(tagsCSV, ",") {
		add(part)
	}
	add(singleTag)

	return slugs
}

func applySort(query *model.Builder[models.Post], sort string) *model.Builder[models.Post] {
	switch sort {
	case "oldest":
		return query.OrderBy("published_at").OrderBy("id")
	case "most_viewed":
		return query.OrderByDesc("views").Latest("published_at").Latest("id")
	case "longest":
		return query.OrderByDesc("reading_time").Latest("published_at").Latest("id")
	case "shortest":
		return query.OrderBy("reading_time").Latest("published_at").Latest("id")
	case "title_asc":
		return query.OrderBy("title").OrderBy("id")
	case "title_desc":
		return query.OrderByDesc("title").OrderByDesc("id")
	default:
		return query.Latest("published_at").Latest("id")
	}
}
